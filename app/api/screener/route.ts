import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { ASSETS } from '@/lib/assets';
import { getAssetDetail } from '@/lib/market-data';
import { computeExtendedTechnical } from '@/lib/technical-pro';
import { FUNDAMENTAL_STOCKS } from '@/lib/fundamental-data';
import { awardQuest } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'technical', requiredAction: 'screener.run' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };

  const body = await req.json().catch(() => ({}));
  const mode = body.mode === 'fundamental' ? 'fundamental' : 'technical';
  const maxRsi = body.maxRsi != null && body.maxRsi !== '' ? Number(body.maxRsi) : null;
  const minRsi = body.minRsi != null && body.minRsi !== '' ? Number(body.minRsi) : null;
  const minScore = body.minScore != null && body.minScore !== '' ? Number(body.minScore) : null;
  const maxPe = body.maxPe != null && body.maxPe !== '' ? Number(body.maxPe) : null;
  const patternOnly = Boolean(body.patternOnly);

  awardQuest(user.id, 'first_screener');

  if (mode === 'fundamental') {
    const stocks = FUNDAMENTAL_STOCKS.filter((s) => {
      if (minScore != null && s.score < minScore) return false;
      if (maxPe != null && maxPe > 0 && (s.pe <= 0 || s.pe > maxPe)) return false;
      return true;
    }).sort((a, b) => b.score - a.score);
    return NextResponse.json({ mode: 'fundamental', results: stocks });
  }

  const rows = await Promise.all(
    ASSETS.map(async (a) => {
      const detail = await getAssetDetail(a.id, '3M');
      if (!detail) return null;
      const tech = computeExtendedTechnical(detail.candles);
      const bullCount = tech.rows.filter((r) => r.signal === 'bull').length;
      const bearCount = tech.rows.filter((r) => r.signal === 'bear').length;
      return {
        assetId: a.id,
        symbol: a.symbol,
        nameFa: a.nameFa,
        nameEn: a.nameEn,
        icon: a.icon,
        price: detail.quote.price,
        unit: detail.quote.unit,
        changePct: detail.quote.changePct,
        status: detail.status,
        rsi: tech.summary.rsi != null ? Number(tech.summary.rsi.toFixed(1)) : null,
        mfi: Number(tech.summary.mfi.toFixed(1)),
        cci: Number(tech.summary.cci.toFixed(1)),
        roc: Number(tech.summary.roc.toFixed(2)),
        adx: tech.summary.adx != null ? Number(tech.summary.adx.toFixed(1)) : null,
        bullCount,
        bearCount,
        rating: bullCount > bearCount + 2 ? 'BUY' : bearCount > bullCount + 2 ? 'SELL' : 'NEUTRAL',
        patterns: tech.patterns,
      };
    })
  );

  const filtered = rows.filter((r): r is NonNullable<typeof r> => {
    if (!r) return false;
    if (maxRsi != null && (r.rsi == null || r.rsi > maxRsi)) return false;
    if (minRsi != null && (r.rsi == null || r.rsi < minRsi)) return false;
    if (patternOnly && r.patterns.length === 0) return false;
    return true;
  });

  return NextResponse.json({ mode: 'technical', results: filtered });
}
