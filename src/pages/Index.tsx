
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { getActiveCampaigns, Campaign } from '@/services/campaignService';
import CampaignCard from '@/components/campaigns/CampaignCard';

const Index = () => {
  const navigate = useNavigate();
  const { currentUser, loading } = useAuth();
  
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  
  useEffect(() => {
    const fetchCampaigns = async () => {
      const allCampaigns = await getActiveCampaigns();
      setCampaigns(allCampaigns.slice(0, 3));
    };
    
    fetchCampaigns();
  }, []);
  
  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }
  
  // If user is authenticated, redirect to their dashboard
  if (currentUser) {
    switch (currentUser.role) {
      case 'student':
        navigate('/student');
        return null;
      case 'donor':
        navigate('/donor');
        return null;
      case 'admin':
        navigate('/admin');
        return null;
      default:
        break;
    }
  }
  
  // Show landing page for unauthenticated users
  return (
    <div className="container mx-auto">
      <div className="py-12 md:py-24">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-4xl md:text-6xl font-bold font-montserrat mb-6 hero-gradient bg-clip-text text-transparent">
            Education Crowdfunding Platform
          </h1>
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl">
            EduChainSpark connects students with donors through secure, 
            transparent blockchain technology. Fund education, track impact, 
            and change lives.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button 
              size="lg"
              className="bg-eduPurple-600 hover:bg-eduPurple-700"
              onClick={() => navigate('/login')}
            >
              Login
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate('/register')}
            >
              Register
            </Button>
          </div>
        </div>

        <div className="mt-20 space-y-12">
          <div className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold font-montserrat mb-2">
              How It Works
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Our blockchain platform makes education funding simple, secure, and transparent
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="card-hover">
              <CardHeader>
                <div className="bg-eduPurple-100 dark:bg-eduPurple-900 w-12 h-12 flex items-center justify-center rounded-full mb-4">
                  <span className="text-2xl font-bold text-eduPurple-600 dark:text-eduPurple-300">1</span>
                </div>
                <CardTitle>Students Create Campaigns</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Students submit verified documents and create funding campaigns for their education
                </p>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <div className="bg-eduBlue-100 dark:bg-eduBlue-900 w-12 h-12 flex items-center justify-center rounded-full mb-4">
                  <span className="text-2xl font-bold text-eduBlue-600 dark:text-eduBlue-300">2</span>
                </div>
                <CardTitle>Verification Process</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Advanced AI and admin verification ensure all campaigns are legitimate and transparent
                </p>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <div className="bg-eduPurple-100 dark:bg-eduPurple-900 w-12 h-12 flex items-center justify-center rounded-full mb-4">
                  <span className="text-2xl font-bold text-eduPurple-600 dark:text-eduPurple-300">3</span>
                </div>
                <CardTitle>Secure Donations</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Donate with any currency - blockchain ensures transparent and efficient fund transfers
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-20">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold font-montserrat mb-2">
              Featured Campaigns
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Help these verified students achieve their educational goals
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Button 
              variant="outline" 
              onClick={() => navigate('/campaigns')}
            >
              View All Campaigns
            </Button>
          </div>
        </div>

        <div className="mt-20 bg-gray-50 dark:bg-gray-800 p-8 md:p-12 rounded-xl">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl md:text-3xl font-bold font-montserrat mb-4">
              Transparent, Secure, Impactful
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Our blockchain technology ensures every donation is securely tracked and verified.
              With just 0.1% platform fee, nearly all funds go directly to students.
            </p>
            <Button 
              className="bg-eduBlue-500 hover:bg-eduBlue-600"
              onClick={() => navigate('/register')}
            >
              Join Education Crowdfunding
            </Button>
          </div>
        </div>

        {/* Quick Access Navigation */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📚 For Students
              </CardTitle>
              <CardDescription>
                Create campaigns and get funding
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button onClick={() => navigate('/student')} className="w-full">
                Student Dashboard
              </Button>
            </CardFooter>
          </Card>

          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                💝 For Donors
              </CardTitle>
              <CardDescription>
                Support education goals
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button onClick={() => navigate('/donor')} className="w-full">
                Donor Dashboard
              </Button>
            </CardFooter>
          </Card>

          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                ✅ For Admins
              </CardTitle>
              <CardDescription>
                Verify and manage campaigns
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button onClick={() => navigate('/admin')} className="w-full">
                Admin Panel
              </Button>
            </CardFooter>
          </Card>

          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🔍 Browse All
              </CardTitle>
              <CardDescription>
                Explore active campaigns
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button onClick={() => navigate('/campaigns')} variant="outline" className="w-full">
                View Campaigns
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
