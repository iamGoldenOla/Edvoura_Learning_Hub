import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import SchoolSheets from '@/components/school/SchoolSheets';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#F7F8FC] selection:bg-[#F5C518] selection:text-[#060E1C] font-body overflow-x-clip">
      <Navbar />
      <main className="flex-1">
        <SchoolSheets />
      </main>
      <Footer />
    </div>
  );
}
