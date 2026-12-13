import React from 'react';

const HowItWorksSection = () => {
  const steps = [
    {
      num: 1,
      color: 'bg-indigo-600 shadow-indigo-600/30',
      title: 'Explore & Pick Task',
      desc: 'Browse active quizzes, coding challenges, or template design tasks created by admins.',
    },
    {
      num: 2,
      color: 'bg-purple-600 shadow-purple-600/30',
      title: 'Join with Entry Fee',
      desc: 'Use your wallet credits to join. Your entry fee is pooled into the guaranteed prize pool.',
    },
    {
      num: 3,
      color: 'bg-amber-600 shadow-amber-600/30',
      title: 'Solve & Submit',
      desc: 'Attempt the timed exam or upload project files before the countdown expires.',
    },
    {
      num: 4,
      color: 'bg-emerald-600 shadow-emerald-600/30',
      title: 'Claim Cash Prize',
      desc: 'Top rankers are awarded real prize money directly deposited into their winning wallet.',
    },
  ];

  return (
    <section id="how-it-works" className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-400 mb-2">
            Simple & Transparent
          </h2>
          <h3 className="text-3xl font-extrabold text-white">
            How SkillArena Works
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-3"
            >
              <div
                className={`w-10 h-10 rounded-xl ${step.color} font-bold text-white flex items-center justify-center shadow-lg`}
              >
                {step.num}
              </div>
              <h4 className="text-base font-bold text-white">{step.title}</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
