import { getDashboard } from '@/lib/market-data';
import Ticker from '@/components/Ticker';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const data = await getDashboard();

  return (
    <>
      <Ticker cards={data.cards} />
      <DashboardClient cards={data.cards} riskProfile={null} />
    </>
  );
}