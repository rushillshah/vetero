
import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, ROUTES } from '../constants';
import Button from '../components/common/Button';
import Logo from '../components/common/Logo'; // Import new Logo
import { 
  ArrowUpTrayIcon, 
  ChatBubbleOvalLeftEllipsisIcon, 
  UserGroupIcon, 
  BuildingStorefrontIcon, 
  UsersIcon as SupportUsersIcon, 
  SparklesIcon,
  AcademicCapIcon,
  AdjustmentsHorizontalIcon,
  PlayCircleIcon,
  ChevronRightIcon,
  PuzzlePieceIcon // Added for Custom Role-Play
} from '@heroicons/react/24/outline';

const SectionTitle: React.FC<{ children: React.ReactNode, className?: string, subtitle?: string }> = ({ children, className, subtitle }) => (
  <div className={`text-center mb-12 md:mb-16 ${className || ''}`}>
    <h2 className="text-4xl md:text-5xl font-bold text-brand-text mb-3">
      {children}
    </h2>
    {subtitle && <p className="text-lg text-brand-text-light max-w-2xl mx-auto">{subtitle}</p>}
  </div>
);

interface StepCardProps {
  icon: React.ReactElement<{ className?: string }>;
  title: string;
  description: string;
  stepNumber: number;
}

const StepCard: React.FC<StepCardProps> = ({icon, title, description, stepNumber}) => (
    <div className="relative flex flex-col items-center text-center p-6 md:p-8 bg-brand-surface rounded-xl shadow-xl hover:shadow-2xl transition-shadow duration-300 transform hover:-translate-y-1">
        <div className="absolute top-4 left-4 w-10 h-10 bg-brand-accent text-white rounded-full flex items-center justify-center text-lg font-bold shadow-md">
            {stepNumber}
        </div>
        <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-brand-accent/10 to-brand-accent/20 text-brand-accent rounded-full mb-6 mt-8">
            {React.cloneElement(icon, { className: "w-10 h-10" })}
        </div>
        <h3 className="text-2xl font-semibold text-brand-text mb-3">{title}</h3>
        <p className="text-brand-text-medium text-base">{description}</p>
    </div>
);

interface UseCaseCardProps {
  icon: React.ReactElement<{ className?: string }>;
  title: string;
  description: string;
}

const UseCaseCard: React.FC<UseCaseCardProps> = ({icon, title, description}) => (
  <div className="bg-brand-surface p-6 rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-105 group">
    <div className="flex items-center text-brand-accent mb-4">
      {React.cloneElement(icon, { className: "w-8 h-8 transition-transform duration-300 group-hover:scale-110" })}
      <h4 className="ml-4 text-xl font-semibold text-brand-text">{title}</h4>
    </div>
    <p className="text-base text-brand-text-medium">{description}</p>
  </div>
);

// TestimonialCard component is no longer used, so it can be removed if not used elsewhere
// const TestimonialCard: React.FC<{quote: string, author: string, company: string, avatar?: string}> = ({quote, author, company, avatar}) => (
//   ...
// );

export const LandingPage: React.FC = () => { 
  // Placeholder avatars are no longer needed for testimonials
  // const placeholderAvatar1 = "https://via.placeholder.com/100/2563eb/ffffff?text=ER";
  // const placeholderAvatar2 = "https://via.placeholder.com/100/16a34a/ffffff?text=MC";
  // const placeholderAvatar3 = "https://via.placeholder.com/100/f59e0b/ffffff?text=AK";


  return (
    <div className="bg-brand-base min-h-screen font-sans">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-brand-accent-dark text-white overflow-hidden min-h-[90vh] md:min-h-[95vh] flex flex-col justify-center items-center py-12"> {/* Added min-height and flex properties */}
        {/* Animated Background Shapes */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 md:w-96 md:h-96 bg-brand-accent/5 rounded-full filter blur-3xl animate-subtle-pulse opacity-60 md:opacity-40 pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 md:w-[28rem] md:h-[28rem] bg-blue-500/5 rounded-full filter blur-3xl animate-subtle-pulse pointer-events-none" style={{animationDelay: '0.5s', opacity: '0.5'}}></div>
        
        <div className="container mx-auto px-6 text-center relative z-10 flex flex-col items-center">
          <div className="mb-10 md:mb-12"> {/* Increased logo margin */}
            <Logo className="h-20 w-20 md:h-24 md:w-24 text-white animate-subtle-pulse" style={{animationDelay: '0.1s'}}/>
          </div>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-8 md:mb-10 leading-tight animate-fadeInUp" style={{animationDelay: '0.2s'}}> {/* Increased headline margin */}
            Train Your Team with <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-accent-light to-blue-400">AI Voice Simulations</span>.
          </h1>
          <p className="text-xl md:text-2xl text-slate-300 mb-12 md:mb-16 max-w-3xl mx-auto animate-fadeInUp" style={{animationDelay: '0.4s'}}> {/* Increased subheadline margin */}
            {APP_NAME}: Realistic, voice-based training environments from your existing documents.
          </p>
          <div className="space-y-4 sm:space-y-0 sm:space-x-6 animate-fadeInUp" style={{animationDelay: '0.6s'}}>
            <Link to={ROUTES.AUTH}>
              <Button size="lg" variant="primary" className="w-full sm:w-auto bg-brand-accent hover:bg-brand-accent-hover text-white shadow-lg hover:shadow-glow-accent-lg transition-all duration-300 transform hover:scale-105 py-3.5 px-8 text-lg">
                Get Started Free
                <ChevronRightIcon className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button size="lg" variant="ghost" className="w-full sm:w-auto text-white border-2 border-slate-500 hover:border-brand-accent-light hover:bg-brand-accent-light/10 hover:text-brand-accent-light transition-all duration-300 py-3.5 px-8 text-lg">
                Learn More
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 md:py-28 bg-brand-surface-alt">
        <div className="container mx-auto px-6">
          <SectionTitle subtitle="Transforming your documentation into interactive learning experiences is simple.">
            How {APP_NAME} Works
          </SectionTitle>
          <div className="grid md:grid-cols-3 gap-8 md:gap-10 max-w-6xl mx-auto">
            <StepCard 
                icon={<ArrowUpTrayIcon />}
                title="Upload Content"
                description="Securely provide your handbooks, guides, or product documentation (PDF, DOCX, TXT)."
                stepNumber={1}
            />
             <StepCard 
                icon={<AdjustmentsHorizontalIcon />}
                title="Define Scenario"
                description="Craft training prompts to set the stage, AI agent persona, and learning objectives."
                stepNumber={2}
            />
            <StepCard 
                icon={<ChatBubbleOvalLeftEllipsisIcon />}
                title="Interact & Learn"
                description="Your team engages in realistic voice conversations, receiving contextual feedback and practice."
                stepNumber={3}
            />
          </div>
        </div>
      </section>

      {/* Use Case / Personas */}
      <section className="py-20 md:py-28 bg-brand-base">
        <div className="container mx-auto px-6">
          <SectionTitle subtitle={`Versatile AI simulations tailored for various roles and training needs.`}>
            Empower Every Team
          </SectionTitle>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <UseCaseCard 
                icon={<BuildingStorefrontIcon/>}
                title="Sales Mastery"
                description="Refine objection handling, pitch delivery, and negotiation skills in dynamic client interaction simulations."
            />
            <UseCaseCard 
                icon={<SupportUsersIcon/>}
                title="Support Excellence"
                description="Boost empathy, problem-solving, and de-escalation with challenging customer service scenarios."
            />
            <UseCaseCard 
                icon={<UserGroupIcon/>}
                title="Effective Onboarding"
                description="Accelerate new hire training on policies, product knowledge, and role-specific tasks efficiently."
            />
             <UseCaseCard 
                icon={<AcademicCapIcon/>}
                title="Compliance & Ethics"
                description="Ensure deep understanding of regulations and ethical guidelines through interactive, memorable scenarios."
            />
             <UseCaseCard 
                icon={<SparklesIcon/>}
                title="Product Champions"
                description="Solidify product knowledge by answering AI's targeted questions and explaining complex features."
            />
            <UseCaseCard 
                icon={<PuzzlePieceIcon/>}
                title="Custom Role-Play"
                description="Highly adaptable for any role requiring critical thinking, communication, and decision-making skills."
            />
          </div>
        </div>
      </section>

      {/* Live Preview or Animated Demo */}
      <section id="live-preview" className="py-20 md:py-28 bg-gradient-to-b from-slate-800 to-slate-900 text-white">
        <div className="container mx-auto px-6">
          <SectionTitle className="text-white" subtitle="Witness the power of AI-driven voice simulations.">
            Experience Vetero Live
          </SectionTitle>
          <div className="max-w-4xl mx-auto bg-slate-700/30 rounded-xl shadow-2xl p-4 md:p-6 border border-slate-600/50 relative overflow-hidden">
            <div className="aspect-w-16 aspect-h-9 bg-slate-900 rounded-lg flex flex-col items-center justify-center relative">
              <PlayCircleIcon className="w-28 h-28 text-brand-accent opacity-70 hover:opacity-100 transition-opacity cursor-pointer transform hover:scale-110 duration-300" />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                <p className="text-white text-xl font-semibold">Play Demo Video</p>
              </div>
            </div>
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-brand-accent/10 rounded-full filter blur-2xl animate-subtle-pulse pointer-events-none"></div>
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/10 rounded-full filter blur-2xl animate-subtle-pulse pointer-events-none" style={{animationDelay: '0.4s'}}></div>
            <p className="text-center mt-8 text-slate-300 text-lg">
              (Interactive demo or embedded video showcasing a training session will be here)
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials / Logos Section Removed */}

      {/* CTA Section (Final) */}
      <section className="py-24 md:py-32 bg-gradient-to-br from-brand-accent-dark via-brand-accent to-blue-700 text-white">
        <div className="container mx-auto px-6 text-center flex flex-col items-center">
          <Logo className="h-16 w-16 text-white mb-6 animate-subtle-pulse"/>
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to Supercharge Your Team?</h2>
          <p className="text-xl md:text-2xl opacity-90 mb-12 max-w-3xl mx-auto">
            Unlock the potential of AI-driven voice training. Create your first module and see the difference.
          </p>
          <Link to={ROUTES.AUTH}>
            <Button size="lg" className="bg-white text-brand-accent hover:bg-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 py-4 px-10 text-xl">
              Start Training with {APP_NAME}
              <ChevronRightIcon className="w-6 h-6 ml-3" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-slate-900 text-slate-400 text-center text-sm">
        <div className="container mx-auto px-6">
          <div className="flex justify-center mb-6">
            <Logo className="h-10 w-10 text-slate-500"/>
          </div>
          <p className="mb-4">&copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved. Elevating teams through AI.</p>
          <div className="space-x-6">
            <a href="#" className="hover:text-brand-accent-light transition-colors">Terms</a>
            <a href="#" className="hover:text-brand-accent-light transition-colors">Privacy</a>
            <a href="#" className="hover:text-brand-accent-light transition-colors">Contact</a>
          </div>
        </div>
      </footer>
       <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
        }
        
      `}</style>
    </div>
  );
};
