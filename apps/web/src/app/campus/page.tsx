import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import SchoolSheets from '@/components/school/SchoolSheets';

export default function CampusPage() {
  return (
    <div className="flex flex-col min-h-screen bg-transparent selection:bg-[#F5C518] selection:text-[#060E1C] font-body overflow-x-clip">
      <Navbar />
      <main className="flex-1">
        <SchoolSheets campusOnly />
      </main>
      <Footer transparentCampus showDispatch={false} />
    </div>
  );
}
