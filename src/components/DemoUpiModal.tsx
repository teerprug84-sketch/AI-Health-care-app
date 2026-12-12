import React, { useState } from 'react';
import { CheckCircle2, Clock, IndianRupee, ShieldAlert, X, XCircle } from 'lucide-react';
import { apiRequest } from '../api';
import type { DoctorProfile, LanguageCode, PaymentStatus } from '../types';
import { t } from '../i18n/translations';

interface DemoUpiModalProps {
  doctor: DoctorProfile;
  date: string;
  timeSlot: string;
  consultationType: 'video' | 'audio' | 'in_person';
  symptomsNote: string;
  language: LanguageCode;
  onClose: () => void;
  onPaymentSucceeded: (payment: {
    transactionRef: string;
    upiHandle: string;
    status: 'successful';
  }) => void;
}

export const DemoUpiModal: React.FC<DemoUpiModalProps> = ({
  doctor,
  date,
  timeSlot,
  consultationType,
  language,
  onClose,
  onPaymentSucceeded,
}) => {
  const [upiHandle, setUpiHandle] = useState('student.demo@okaxis');
  const [outcome, setOutcome] = useState<PaymentStatus>('successful');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    status: PaymentStatus;
    transactionRef: string;
    timestamp: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSimulatePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setProcessing(true);
    try {
      const res = await apiRequest<{
        simulated: boolean;
        status: PaymentStatus;
        transactionRef: string;
        timestamp: string;
      }>('/api/payments/demo', {
        method: 'POST',
        body: JSON.stringify({
          amount: doctor.consultationFee,
          upiHandle,
          outcome,
          doctorName: doctor.name,
        }),
      });
      setResult({
        status: res.status,
        transactionRef: res.transactionRef,
        timestamp: res.timestamp,
      });
      if (res.status === 'successful') {
        onPaymentSucceeded({
          transactionRef: res.transactionRef,
          upiHandle,
          status: 'successful',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo payment failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-slate-900 dark:text-slate-100 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
              DEMO PAYMENT · NO REAL MONEY TRANSFERRED
            </p>
            <h2 className="font-display text-lg font-bold">
              {t(language, 'demoPaymentTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Safety Warning */}
          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              Simulated UPI interface for school project presentation. Do <strong>NOT</strong> enter real UPI PINs, banking passwords, or card numbers.
            </span>
          </div>

          {/* Payment Summary */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Specialist</span>
              <span className="font-semibold">{doctor.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Schedule</span>
              <span className="font-mono-num text-xs">
                {date} · {timeSlot} ({consultationType})
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <span className="font-semibold">Appointment Amount</span>
              <span className="font-mono-num text-lg font-bold text-sky-600 dark:text-sky-400 inline-flex items-center">
                <IndianRupee className="w-4 h-4" />
                {doctor.consultationFee}
              </span>
            </div>
          </div>

          {result ? (
            /* Receipt / Outcome View */
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] text-center space-y-3">
              {result.status === 'successful' ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              ) : result.status === 'pending' ? (
                <Clock className="w-10 h-10 text-amber-500 mx-auto" />
              ) : (
                <XCircle className="w-10 h-10 text-rose-500 mx-auto" />
              )}
              <h3 className="font-display font-bold text-base">
                Demo Payment {result.status.toUpperCase()}
              </h3>
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-mono-num">
                <p>Ref: {result.transactionRef}</p>
                <p>UPI Handle: {upiHandle}</p>
                <p>{new Date(result.timestamp).toLocaleString()}</p>
              </div>
              {result.status !== 'successful' && (
                <p className="text-xs text-rose-600 dark:text-rose-300">
                  Booking was not confirmed because simulated payment did not succeed. You may retry below.
                </p>
              )}
              <div className="pt-2 flex gap-2">
                {result.status !== 'successful' && (
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Retry Simulation
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {result.status === 'successful' ? 'Done' : 'Close'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSimulatePay} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Demo UPI ID (Virtual Payment Address)
                </label>
                <input
                  type="text"
                  required
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  placeholder="student.demo@okaxis"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Select Demo Outcome to Test
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['successful', 'pending', 'failed'] as PaymentStatus[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setOutcome(opt)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                        outcome === opt
                          ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
              >
                {processing
                  ? 'Simulating UPI Gateway...'
                  : `Simulate Demo Payment · ₹${doctor.consultationFee}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
