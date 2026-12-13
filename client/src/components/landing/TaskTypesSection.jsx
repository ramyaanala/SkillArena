import React from 'react';
import { Card, CardContent } from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';

const TaskTypesSection = () => {
  return (
    <section id="task-types" className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-400 mb-2">
            Multi-Format Competitions
          </h2>
          <h3 className="text-3xl font-extrabold text-white">
            Every Skill Format Covered
          </h3>
          <p className="text-slate-400 text-sm mt-3">
            Admin hosts create tailored exams. Students choose the arena that matches their strengths.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1: Quiz */}
          <Card className="hover:border-indigo-500/50 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-950 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <QuizIcon fontSize="large" />
              </div>
              <h4 className="text-xl font-bold text-white">Timed MCQ Quizzes</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Speed meets precision. Answer conceptual, aptitude, or domain-specific multiple choice questions.
                Instant automated grading with tie-breaker countdowns.
              </p>
              <div className="pt-2 text-xs text-indigo-300 font-medium flex items-center gap-1">
                <span>⚡ Instant Evaluation</span>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Coding */}
          <Card className="hover:border-emerald-500/50 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-950 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <CodeIcon fontSize="large" />
              </div>
              <h4 className="text-xl font-bold text-white">Coding Challenges</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Solve algorithmic problems in JavaScript, Python, C++, or Java.
                Run your code against public test cases and submit for hidden automated test evaluation.
              </p>
              <div className="pt-2 text-xs text-emerald-300 font-medium flex items-center gap-1">
                <span>💻 Multi-Language IDE & Runner</span>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Template */}
          <Card className="hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-purple-950 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <WebIcon fontSize="large" />
              </div>
              <h4 className="text-xl font-bold text-white">Template & Project Builds</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Download starter code and build features according to rubric guidelines.
                Submit your GitHub repo or zip file for thorough Admin review and score allocation.
              </p>
              <div className="pt-2 text-xs text-purple-300 font-medium flex items-center gap-1">
                <span>🎨 Expert Admin Review & Feedback</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default TaskTypesSection;
