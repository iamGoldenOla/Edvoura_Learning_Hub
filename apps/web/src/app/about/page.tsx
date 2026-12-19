import { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { Target, Heart, Globe, Shield, Users, BookOpen, Award, ArrowRight, Star } from 'lucide-react';
import Link from 'next/link';
import SchoolBuildingHero from '@/components/marketing/SchoolBuildingHero';

export const metadata: Metadata = {
  title: 'About Edvoura | Transforming Education Across Continents',
  description:
    'Edvoura Learning Hub connects learners with elite educators, combining curriculum-aligned live tutoring with pedagogical interactive tools for Grades 1–12.',
  openGraph: {
    title: 'About Edvoura | Transforming Education Across Continents',
    description:
      'Learn about Edvoura mission to make world-class K-12 education accessible to every child.',
  },
};

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen bg-off-white selection:bg-yellow selection:text-navy font-body">
      <Navbar />

      <SchoolBuildingHero
        variant="academy"
        eyebrow="Our Story & Global School Identity"
        title="Building the Future of Global Learning for Every Age."
        description="Edvoura Learning Hub connects Early Years, Grades 1–12 learners, exam candidates, and adult students with certified tutors and structured live instruction — wherever they live."
        actions={
          <>
            <Link
              href="/signup?role=parent"
              className="glass-pill-btn-navy inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full font-heading font-black text-xs leading-none uppercase tracking-wider"
            >
              Get Started Today <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/services"
              className="glass-pill-btn inline-flex items-center gap-2 px-5 py-2 rounded-full font-bold text-xs leading-none"
            >
              Explore Programs
            </Link>
          </>
        }
      />

      {/* Mission & Vision */}
      <section className="bg-white py-24 md:py-32 relative border-b-8 border-navy">
        <div className="marketing-container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <div className="bg-white border-4 border-navy shadow-[12px_12px_0px_#0A1628] rounded-[2rem] p-10 md:p-14 hover:-translate-y-2 hover:shadow-[8px_8px_0px_#0A1628] transition-all duration-300 transform -rotate-1">
              <div className="w-20 h-20 bg-yellow border-4 border-navy rounded-2xl flex items-center justify-center mb-8 shadow-[4px_4px_0px_#0A1628] rotate-3">
                <Target className="w-10 h-10 text-navy" />
              </div>
              <h2 className="font-heading font-black text-navy text-4xl mb-6">Our Mission</h2>
              <p className="text-navy text-lg leading-relaxed font-bold">
                To democratise quality education across Nigeria by connecting K-12 students with expert, vetted tutors through an interactive, technology-driven learning platform that empowers students, supports parents, and enables educators.
              </p>
            </div>
            
            <div className="bg-navy border-4 border-navy shadow-[12px_12px_0px_#F5C518] rounded-[2rem] p-10 md:p-14 hover:-translate-y-2 hover:shadow-[8px_8px_0px_#F5C518] transition-all duration-300 transform rotate-1">
              <div className="w-20 h-20 bg-white border-4 border-navy rounded-2xl flex items-center justify-center mb-8 shadow-[4px_4px_0px_#0A1628] -rotate-3">
                <Globe className="w-10 h-10 text-navy" />
              </div>
              <h2 className="font-heading font-black text-white text-4xl mb-6 drop-shadow-[2px_2px_0px_#0A1628]">Our Vision</h2>
              <p className="text-white text-lg leading-relaxed font-bold">
                To become Africa&apos;s most trusted K-12 online learning platform — where every child has a personal learning path, every parent has full visibility, and every tutor has the tools to change lives.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-off-white py-24 md:py-32 relative border-b-8 border-navy">
        <div className="marketing-container relative">
          <div className="text-center mb-20 bg-info border-4 border-navy p-8 rounded-[2rem] shadow-[10px_10px_0px_#0A1628] inline-block mx-auto transform -rotate-2">
            <h2 className="font-heading font-black text-white" style={{ fontSize: 'clamp(2.5rem, 4vw, 4rem)' }}>
              What Drives Us
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: Heart, title: 'Student First', desc: 'Every decision we make begins and ends with the learner\'s success.', color: 'bg-error' },
              { icon: Shield, title: 'Trust & Safety', desc: 'Vetted tutors, secure sessions, and full transparency for parents.', color: 'bg-success' },
              { icon: Award, title: 'Excellence', desc: 'We hold ourselves to the same standard we expect of our students.', color: 'bg-yellow' },
              { icon: Users, title: 'Community', desc: 'Learning is social. We build connections, not just content.', color: 'bg-info' },
            ].map((v, i) => (
              <div key={v.title} className="bg-white border-4 border-navy rounded-[2rem] p-8 text-center hover:-translate-y-2 hover:shadow-[6px_6px_0px_#0A1628] shadow-[10px_10px_0px_#0A1628] transition-all duration-300">
                <div className={`w-20 h-20 ${v.color} border-4 border-navy rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-[4px_4px_0px_#0A1628] ${i % 2 === 0 ? 'rotate-6' : '-rotate-6'}`}>
                  <v.icon className={`w-10 h-10 ${v.color === 'bg-yellow' ? 'text-navy' : 'text-white'}`} />
                </div>
                <h3 className="font-heading font-black text-navy text-2xl mb-4">{v.title}</h3>
                <p className="text-navy font-bold text-base leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="bg-white py-24 md:py-32 border-b-8 border-navy">
        <div className="marketing-container">
          <div className="text-center mb-20">
            <h2 className="font-heading font-black text-navy" style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}>
              The Team Behind Edvoura
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-16 max-w-5xl mx-auto">
            {[
              { name: 'Akinola Olujobi', role: 'Founder & CEO', initial: 'A', color: 'bg-navy', tilt: 'rotate-3' },
              { name: 'Dr. Folashade Oni', role: 'Head of Curriculum', initial: 'F', color: 'bg-yellow', tilt: '-rotate-2' },
              { name: 'Emeka Nwosu', role: 'CTO', initial: 'E', color: 'bg-info', tilt: 'rotate-6' },
            ].map((member) => (
              <div key={member.name} className="text-center group">
                <div className={`w-40 h-40 ${member.color} border-4 border-navy rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-white text-6xl font-heading font-black group-hover:scale-105 shadow-[10px_10px_0px_#0A1628] transition-all duration-300 ${member.tilt} group-hover:rotate-0`}>
                  <span className={member.color === 'bg-yellow' ? 'text-navy' : 'text-white'}>{member.initial}</span>
                </div>
                <h3 className="font-heading font-black text-navy text-3xl mb-1">{member.name}</h3>
                <p className="text-navy font-bold text-lg">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brutalist CTA */}
      <section className="bg-success relative py-24 md:py-32 overflow-hidden border-b-8 border-navy z-10">
        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(0,0,0,0.1)_50%,transparent_75%,transparent_100%)] bg-[length:150px_150px]" />
        <div className="marketing-container relative z-10 max-w-4xl text-center">
          <h2 className="font-heading font-black text-white text-3xl sm:text-5xl md:text-7xl mb-8 tracking-tight drop-shadow-[4px_4px_0px_#0A1628] sm:drop-shadow-[6px_6px_0px_#0A1628] transform rotate-[-2deg] break-words">
            WANT TO JOIN THE TEAM?
          </h2>
          <Link
            href="/careers"
            className="glass-pill-btn-navy inline-flex items-center justify-center gap-2 font-heading font-black px-8 sm:px-10 py-3 rounded-full text-base sm:text-xl leading-none w-full sm:w-auto"
          >
            VIEW OPENINGS <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
