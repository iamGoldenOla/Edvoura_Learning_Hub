import RoleChatBox from '@/components/dashboards/RoleChatBox';
import { requireAppViewer } from '@/lib/app-context';

export default async function StudentTutorChatPage() {
  const viewer = await requireAppViewer();
  const senderName = viewer.currentUser.profile.fullName ?? 'Student';

  return (
    <div className="mx-auto max-w-[1680px] space-y-10 p-6 sm:p-8 pb-24">
      <div className="border-[4px] border-dark rounded-[28px] bg-white shadow-[10px_10px_0px_#060E1C] overflow-hidden">
        <div className="p-8 border-b-[4px] border-dark bg-sky-100">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-[0.92] text-dark">
            Messages
          </h1>
          <p className="mt-4 text-sm md:text-base font-bold text-dark/70 max-w-xl">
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
