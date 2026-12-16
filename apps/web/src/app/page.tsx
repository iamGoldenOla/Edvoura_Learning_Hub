import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import HumanSchoolHome from '@/components/school/HumanSchoolHome';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#FAF7F0] selection:bg-[#F5C518] selection:text-[#060E1C] font-body overflow-x-clip">
      <Navbar />
      <main className="flex-1">
        <HumanSchoolHome />
      </main>
      <Footer showDispatch={false} />
    </div>
  );
}
