import RoleChatBox from '@/components/dashboards/RoleChatBox';
import { requireAppViewer } from '@/lib/app-context';

export default async function StudentTutorChatPage() {
  const viewer = await requireAppViewer();
  const senderName = viewer.currentUser.profile.fullName ?? 'Student';

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-16">
      <div className="border-[3px] sm:border-[4px] border-dark rounded-[24px] bg-white shadow-[8px_8px_0px_#060E1C] overflow-hidden">
        <div className="p-5 sm:p-7 border-b-[3px] sm:border-b-[4px] border-dark bg-sky-100">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-dark">
            Messages
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-bold text-dark/70 max-w-xl">
            Message your assigned tutor, linked parent/guardian, or Edvoura Support safely. Student-to-student direct messaging is disabled for child safety.
          </p>
        </div>
      </div>

      <RoleChatBox
        title="Student Support Chat"
        senderRole="student"
        senderName={senderName}
        channels={[]}
      />
    </div>
  );
}
