'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { RISK_QUESTIONS } from '@/lib/risk-engine';

export default function RiskAssessmentPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<any>(null);
  const [retake, setRetake] = useState(false);

  useEffect(() => {
    authFetch('/api/risk/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.profile) setResult(d.profile);
      })
      .catch(() => {});
  }, []);

  async function submit(finalAnswers: Record<string, number>) {
    const r = await authFetch('/api/risk/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: finalAnswers }),
    });
    if (r.ok) {
      const d = await r.json();
      setResult(d.profile);
      setRetake(false);
    }
  }

  function pick(qId: string, val: number) {
    const next = { ...answers, [qId]: val };
    setAnswers(next);
    if (step < RISK_QUESTIONS.length - 1) setStep(step + 1);
    else submit(next);
  }

  const q = RISK_QUESTIONS[step];
  const progress = Math.round(((step + 1) / RISK_QUESTIONS.length) * 100);

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'آزمون استاندارد سنجش ریسک سرمایه‌گذار' : 'Investor Risk Assessment'}</div>
          <div className="page-sub">
            {isFa
              ? '۱۰ سؤال در ۵ محور (الهام از استاندارد Falco et al. 2018) — فقط آموزشی و بدون توصیه مالی شخصی'
              : '10 questions across 5 axes (educational profile, not financial advice)'}
          </div>
        </div>
      </div>

      {result && !retake ? (
        <div className="settings-box">
          <div className="settings-body" style={{ textAlign: 'center', padding: '28px 20px' }}>
            <div style={{ fontSize: '42px', marginBottom: '8px' }}>🎯</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: result.info.color }}>
              {isFa ? result.info.labelFa : result.info.labelEn}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--ts)', margin: '6px 0 14px' }}>
              {isFa ? 'امتیاز کل:' : 'Total Score:'} <b style={{ color: '#fff' }}>{result.score} / 40</b> ·{' '}
              {isFa ? 'ریسک:' : 'Risk:'} {isFa ? result.info.riskFa : result.info.riskEn}
            </div>
            <p style={{ maxWidth: '540px', margin: '0 auto 20px', color: 'var(--tp)', lineHeight: 1.8 }}>
              {isFa ? result.info.summaryFa : result.info.summaryEn}
            </p>
            <div className="os-alloc-split">
              <div style={{ width: `${result.info.lowRiskPct}%`, background: '#14b8a6' }}>
                {isFa ? 'کم‌ریسک' : 'Low Risk'} {result.info.lowRiskPct}%
              </div>
              <div style={{ width: `${result.info.highRiskPct}%`, background: '#2962ff' }}>
                {isFa ? 'پرریسک' : 'High Risk'} {result.info.highRiskPct}%
              </div>
            </div>
            <div className="os-ind-grid" style={{ maxWidth: '680px', margin: '20px auto' }}>
              {Object.entries(result.axis_scores || {}).map(([axis, val]) => (
                <div key={axis} className="os-ind-item">
                  <div className="os-ind-name">{axis.toUpperCase()}</div>
                  <div className="os-ind-val">{String(val)} / 8</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/" className="os-btn primary">{isFa ? 'مشاهده هشدارها در داشبورد' : 'View Dashboard Warnings'}</Link>
              <Link href="/models/investment" className="os-btn">{isFa ? 'ساخت مدل سرمایه‌گذاری' : 'Build Allocation Model'}</Link>
              <button className="os-btn" onClick={() => { setRetake(true); setStep(0); setAnswers({}); }}>{isFa ? 'بازآزمون' : 'Retake Quiz'}</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="settings-box" style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div className="settings-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{isFa ? q.axisFa : q.axisEn}</span>
            <span>{step + 1} / {RISK_QUESTIONS.length}</span>
          </div>
          <div className="os-progress-track">
            <div className="os-progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <div className="settings-body">
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#fff', marginBottom: '16px', lineHeight: 1.7 }}>
              {isFa ? q.qFa : q.qEn}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {q.options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => pick(q.id, opt.value)}
                  className={'os-quiz-opt' + (answers[q.id] === opt.value ? ' active' : '')}
                >
                  <span className="os-quiz-num">{opt.value}</span>
                  <span>{isFa ? opt.labelFa : opt.labelEn}</span>
                </button>
              ))}
            </div>
            {step > 0 && (
              <div style={{ marginTop: '16px' }}>
                <button className="os-btn" onClick={() => setStep(step - 1)}>← {isFa ? 'سؤال قبلی' : 'Previous'}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
