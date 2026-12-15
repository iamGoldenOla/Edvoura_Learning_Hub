import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export function GradeAccessRestricted({
  title = 'Class Access Restricted',
  message,
  enrolledGradeName,
}: {
  title?: string;
  message: string;
  enrolledGradeName?: string | null;
}) {
  return (
    <div className="mx-auto max-w-[1120px] p-6 sm:p-8 pb-20">
      <div className="border-[4px] border-dark rounded-[28px] bg-white shadow-[10px_10px_0px_#060E1C] overflow-hidden">
        <div className="p-6 sm:p-8 border-b-[4px] border-dark bg-rose-100 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl border-[3px] border-dark bg-white flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-rose-600" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-dark">{title}</h1>
            <p className="mt-2 text-sm font-bold text-dark/75 max-w-2xl">{message}</p>
            {enrolledGradeName && (
              <p className="mt-2 inline-flex rounded-lg border-2 border-dark bg-white px-3 py-1 text-xs font-black uppercase tracking-wider text-dark">
                Your Enrolled Class: {enrolledGradeName}
              </p>
            )}
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <Link
            href="/dash/student"
            className="inline-flex items-center gap-2 bg-yellow border-[3px] border-dark !text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-3.5 text-xs uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {enrolledGradeName ? `${enrolledGradeName} Dashboard` : 'Your Dashboard'}
          </Link>
        </div>
      </div>
    </div>
  );
}
