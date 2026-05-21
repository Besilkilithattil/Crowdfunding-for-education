
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import StudentWalletConnect from '@/components/auth/StudentWalletConnect';
import DonorWalletConnect from '@/components/auth/DonorWalletConnect';

type UserRole = 'student' | 'donor' | null;

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(false);
  const [walletConnected, setWalletConnected] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    hasLength: false,
    hasUpper: false,
    hasLower: false,
    hasNumber: false
  });
  const { signup } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isStudentEmail = (email: string): boolean => {
    const studentDomains = ['.edu', '.ac.in', '.edu.in', '.sch.in', '.ac.uk'];
    return studentDomains.some(domain => email.toLowerCase().endsWith(domain));
  };

  const checkPasswordStrength = (password: string) => {
    setPasswordStrength({
      hasLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /\d/.test(password)
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'password') {
      checkPasswordStrength(value);
    }
  };

  const isPasswordStrong = Object.values(passwordStrength).every(Boolean);
  const passwordsMatch = formData.password === formData.confirmPassword;

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter your full name',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.email.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter your email address',
        variant: 'destructive',
      });
      return false;
    }

    if (role === 'student' && !isStudentEmail(formData.email)) {
      toast({
        title: 'Invalid Student Email',
        description: 'Students must register with an educational email address (e.g., .edu, .ac.in, .edu.in)',
        variant: 'destructive',
      });
      return false;
    }

    if (!isPasswordStrong) {
      toast({
        title: 'Password Requirements',
        description: 'Password must be at least 8 characters with uppercase, lowercase, and number',
        variant: 'destructive',
      });
      return false;
    }

    if (!passwordsMatch) {
      toast({
        title: 'Password Mismatch',
        description: 'Passwords do not match',
        variant: 'destructive',
      });
      return false;
    }
    
    if (!role) {
      toast({
        title: 'Role Selection Required',
        description: 'Please select whether you are a student or donor',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      await signup(formData.email, formData.password, formData.name, role);
      toast({
        title: 'Account Created!',
        description: 'Your account has been created successfully. Please login.',
      });
      navigate('/login');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      // Handle "already registered" case
      if (errorMessage.includes('already registered') || errorMessage.includes('User already registered')) {
        toast({
          title: 'Account Exists',
          description: 'This email is already registered. Please login or check your email for confirmation link.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Registration Failed',
          description: errorMessage,
          variant: 'destructive',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleWalletConnected = (address: string) => {
    setWalletConnected(true);
    toast({
      title: 'Wallet Connected',
      description: `Connected ${address.slice(0, 6)}...${address.slice(-4)}`,
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="font-montserrat text-3xl font-bold text-eduPurple-600 dark:text-eduPurple-400">
            EduChain<span className="text-eduBlue-500">Spark</span>
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Create your account to get started
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create Account</CardTitle>
            <CardDescription>
              Join our blockchain-powered education funding platform
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleRegister}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={role === 'student' ? 'student@university.edu' : 'name@example.com'}
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  required
                />
                {role === 'student' && (
                  <p className="text-xs text-muted-foreground">
                    Students must use an educational email address (.edu, .ac.in, .edu.in)
                  </p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                
                {formData.password && (
                  <div className="text-xs space-y-1">
                    <div className="flex items-center space-x-2">
                      {passwordStrength.hasLength ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                      <span className={passwordStrength.hasLength ? 'text-green-600' : 'text-red-600'}>
                        At least 8 characters
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {passwordStrength.hasUpper ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                      <span className={passwordStrength.hasUpper ? 'text-green-600' : 'text-red-600'}>
                        Uppercase letter
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {passwordStrength.hasLower ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                      <span className={passwordStrength.hasLower ? 'text-green-600' : 'text-red-600'}>
                        Lowercase letter
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {passwordStrength.hasNumber ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                      <span className={passwordStrength.hasNumber ? 'text-green-600' : 'text-red-600'}>
                        Number
                      </span>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                
                {formData.confirmPassword && (
                  <div className="flex items-center space-x-2 text-xs">
                    {passwordsMatch ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        <span className="text-green-600">Passwords match</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3 text-red-500" />
                        <span className="text-red-600">Passwords do not match</span>
                      </>
                    )}
                  </div>
                )}
              </div>
              
              <div className="space-y-3">
                <Label>I am a: *</Label>
                <RadioGroup 
                  value={role || undefined} 
                  onValueChange={(value) => setRole(value as UserRole)}
                  className="grid grid-cols-2 gap-4"
                >
                  <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-secondary/50">
                    <RadioGroupItem value="student" id="student" />
                    <Label htmlFor="student" className="cursor-pointer flex-1">
                      <div className="font-medium">Student</div>
                      <div className="text-xs text-muted-foreground">Seeking funding for education</div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-secondary/50">
                    <RadioGroupItem value="donor" id="donor" />
                    <Label htmlFor="donor" className="cursor-pointer flex-1">
                      <div className="font-medium">Donor</div>
                      <div className="text-xs text-muted-foreground">Supporting student education</div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {role === 'student' && (
                <Alert>
                  <AlertDescription>
                    <div className="space-y-3">
                      <p className="font-medium">MetaMask Wallet (Optional)</p>
                      <p className="text-sm">You can connect your MetaMask wallet later to receive cryptocurrency donations for your campaigns.</p>
                      <StudentWalletConnect
                        onConnected={handleWalletConnected}
                        className="mt-2"
                      />
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {role === 'donor' && (
                <Alert>
                  <AlertDescription>
                    <div className="space-y-3">
                      <p className="font-medium">MetaMask Wallet (Optional)</p>
                      <p className="text-sm">You can connect your wallet later to make cryptocurrency donations to student campaigns.</p>
                      <DonorWalletConnect
                        onWalletConnected={handleWalletConnected}
                        className="mt-2"
                      />
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button 
                type="submit" 
                className="w-full bg-eduPurple-600 hover:bg-eduPurple-700" 
                disabled={loading || !isPasswordStrong || !passwordsMatch}
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
              <div className="text-sm text-center">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="text-eduPurple-600 hover:text-eduPurple-800 font-medium underline"
                >
                  Sign in here
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>

        <div className="mt-4 text-center text-xs text-gray-500">
          <p>By creating an account, you agree to our Terms of Service and Privacy Policy</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
