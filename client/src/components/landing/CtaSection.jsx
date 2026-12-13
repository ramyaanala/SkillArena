import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@mui/material';

const CtaSection = () => {
  return (
    <section className="py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
          Ready to Compete and Win?
        </h3>
        <p className="text-slate-400 text-sm max-w-xl mx-auto">
          Create your account today as a Student to participate or sign in to host monetary competitions.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-2">
          <Button
            component={Link}
            to="/register"
            variant="contained"
            color="primary"
            size="large"
            sx={{ px: 4, py: 1.5 }}
          >
            Sign Up as Student (+₹100)
          </Button>
          <Button
            component={Link}
            to="/login"
            variant="outlined"
            size="large"
            sx={{ px: 4, py: 1.5, borderColor: '#475569', color: '#e2e8f0' }}
          >
            Existing User Login
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CtaSection;
