import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { User } from '../../context/authTypes';
import { useAuth } from '../../context/useAuth';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardContent, CardFooter } from '../ui/Card';
import { getApiErrorMessage, getThrownErrorMessage } from './authErrors';
import { isAdminRole } from './authRoles';

interface LoginResponse {
  access_token: string;
  user: User;
}

export const LoginForm: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({ email: '', password: '', form: '' });

  const validate = () => {
    let valid = true;
    const newErrors = { email: '', password: '', form: '' };

    if (!formData.email) {
      newErrors.email = 'Email is required';
      valid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Invalid email address';
      valid = false;
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
      valid = false;
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/login`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setErrors((previous) => ({
          ...previous,
          form: getApiErrorMessage(data, 'Login failed'),
        }));
        return;
      }

      const payload = data as Partial<LoginResponse> | null;
      if (!payload?.access_token || !payload.user?.role?.slug) {
        setErrors((previous) => ({
          ...previous,
          form: 'The server returned an invalid response.',
        }));
        return;
      }

      login(payload.access_token, payload.user);
      navigate(
        isAdminRole(payload.user.role.slug)
          ? '/admin-dashboard'
          : '/spin-page',
        { replace: true },
      );
    } catch (error: unknown) {
      setErrors((previous) => ({
        ...previous,
        form: getThrownErrorMessage(
          error,
          'An error occurred during login',
        ),
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 dark:bg-[#0b0c10] p-4 font-sans text-foreground">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4 animate-in fade-in zoom-in duration-700">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight animate-in fade-in slide-in-from-top-4 duration-700 delay-100">
            Welcome Back
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 animate-in fade-in slide-in-from-top-4 duration-700 delay-200">
            Please enter your details to sign in
          </p>
        </div>

        <Card className="border-none shadow-2xl bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300 mt-3">
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errors.form && (
                <div
                  className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {errors.form}
                </div>
              )}
              <Input
                name="email"
                type="email"
                label="Email address"
                placeholder="name@example.com"
                icon={<Mail className="w-4 h-4" />}
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
              />
              <div className="relative">
                <Input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="••••••••"
                  icon={<Lock className="w-4 h-4" />}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-primary transition-colors focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                Sign In
                {!isLoading && <ArrowRight className="ml-2 w-5 h-5" />}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="text-center pt-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="font-bold text-primary hover:text-primary/80 transition-colors"
              >
                Sign up for free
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
