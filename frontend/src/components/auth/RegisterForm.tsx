import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { User } from '../../context/authTypes';
import { useAuth } from '../../context/useAuth';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardContent, CardFooter } from '../ui/Card';
import { getApiErrorMessage, getThrownErrorMessage } from './authErrors';

interface RegisterResponse {
  access_token: string;
  user: User;
}

interface RegisterFields {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
}

type RegisterFieldErrors = Partial<Record<keyof RegisterFields, string>>;

const initialFields: RegisterFields = {
  name: '',
  email: '',
  phoneNumber: '',
  password: '',
};

export const RegisterForm: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState<RegisterFields>(initialFields);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState('');

  const validate = (): boolean => {
    const nextErrors: RegisterFieldErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (
      formData.phoneNumber.trim() &&
      !/^[+\d][\d\s-]{5,}$/.test(formData.phoneNumber.trim())
    ) {
      nextErrors.phoneNumber = 'Enter a valid phone number';
    }

    if (!formData.password) {
      nextErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    setFormError('');
    if (!validate()) return;

    setIsLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/register`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            ...(formData.phoneNumber.trim()
              ? { phoneNumber: formData.phoneNumber.trim() }
              : {}),
          }),
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setFormError(
          getApiErrorMessage(data, 'Registration failed. Please try again.'),
        );
        return;
      }

      const payload = data as Partial<RegisterResponse> | null;
      if (!payload?.access_token || !payload.user?.role?.slug) {
        setFormError('The server returned an invalid response.');
        return;
      }

      login(payload.access_token, payload.user);
      navigate('/spin-page', { replace: true });
    } catch (error: unknown) {
      setFormError(
        getThrownErrorMessage(
          error,
          'Unable to reach the server. Please try again.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    const field = name as keyof RegisterFields;

    setFormData((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 dark:bg-[#0b0c10] p-4 font-sans text-foreground">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4 animate-in fade-in zoom-in duration-700">
            <UserIcon className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight animate-in fade-in slide-in-from-top-4 duration-700 delay-100">
            Create Account
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 animate-in fade-in slide-in-from-top-4 duration-700 delay-200">
            Join and start spinning in a minute
          </p>
        </div>

        <Card className="border-none shadow-2xl bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300 mt-3">
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
            >
              {formError && (
                <div
                  className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {formError}
                </div>
              )}

              <Input
                name="name"
                type="text"
                label="Full name"
                placeholder="Jane Doe"
                icon={<UserIcon className="w-4 h-4" />}
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                error={fieldErrors.name}
              />

              <Input
                name="email"
                type="email"
                label="Email address"
                placeholder="name@example.com"
                icon={<Mail className="w-4 h-4" />}
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                error={fieldErrors.email}
              />

              <Input
                name="phoneNumber"
                type="tel"
                label="Phone number (optional)"
                placeholder="+1 555 123 4567"
                icon={<Phone className="w-4 h-4" />}
                autoComplete="tel"
                value={formData.phoneNumber}
                onChange={handleChange}
                error={fieldErrors.phoneNumber}
              />

              <div className="relative">
                <Input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="At least 6 characters"
                  icon={<Lock className="w-4 h-4" />}
                  autoComplete="new-password"
                  minLength={6}
                  value={formData.password}
                  onChange={handleChange}
                  error={fieldErrors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-primary transition-colors focus:outline-none"
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                className="w-full py-3 text-lg font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all hover:-translate-y-0.5 active:translate-y-0 mt-4"
                isLoading={isLoading}
              >
                Create Account
                {!isLoading && <ArrowRight className="ml-2 w-5 h-5" />}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="text-center pt-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{' '}
              <Link
                to="/"
                className="font-bold text-primary hover:text-primary/80 transition-colors"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </Card>

        <p className="mt-8 text-center text-xs text-gray-500 dark:text-gray-600">
          &copy; {new Date().getFullYear()} Antigravity. All rights reserved.
        </p>
      </div>
    </div>
  );
};
