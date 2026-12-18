import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import SchoolSheets from '@/components/school/SchoolSheets';

export default function CampusPage() {
  return (
    <div
      className="flex flex-col min-h-screen selection:bg-[#F5C518] selection:text-[#060E1C] font-body overflow-x-clip"
      style={{
        background:
          'linear-gradient(180deg, #0D2758 0%, #1F4E96 14%, #5293D6 45%, #C6E4FA 70%, #86BE80 100%)',
      }}
    >
      <Navbar />
      <main className="flex-1">
        <SchoolSheets campusOnly />
      </main>
      <Footer transparentCampus showDispatch={false} />
    </div>
  );
}
