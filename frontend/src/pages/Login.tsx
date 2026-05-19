import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, GraduationCap, KeyRound } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { LoadingSpinner } from '@/components/ui';
import toast from 'react-hot-toast';
import type { Role } from '@/types';

// Fixed demo credentials — role is auto-detected from email
const DEMO_CREDENTIALS = [
  { email: 'admin@vidyasamay.com',   password: 'Admin@123',  role: 'SUPER_ADMIN' as Role, label: 'Super Admin' },
  { email: 'hod@vidyasamay.com',     password: 'Hod@1234',   role: 'HOD' as Role,         label: 'HOD' },
  { email: 'faculty@vidyasamay.com', password: 'Faculty@1',  role: 'FACULTY' as Role,     label: 'Faculty' },
];

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  function onSubmit(data: LoginForm) {
    setLoading(true);
    setTimeout(() => {
      const matched = DEMO_CREDENTIALS.find(
        (c) => c.email === data.email && c.password === data.password
      );
      if (!matched) {
        toast.error('Invalid email or password');
        setLoading(false);
        return;
      }
      const mockUser = {
        id: 'usr_01',
        email: matched.email,
        firstName: matched.label,
        lastName: '',
        role: matched.role,
        tenantId: 'tenant_01',
        departmentId: undefined,
        twoFactorEnabled: false,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      login(mockUser, 'mock-access-token', 'mock-refresh-token');
      toast.success(`Welcome! Signed in as ${matched.label}`);
      navigate('/dashboard');
      setLoading(false);
    }, 800);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-blue-50">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl mb-4 shadow-lg">
            <GraduationCap className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">VIDYASAMAY</h1>
          <p className="text-gray-500 mt-1 text-sm">NEP 2020 Academic Timetable Platform</p>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
            <span className="text-xs text-green-600 font-medium">Phase 1 — Foundation Setup</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Sign In to Continue</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                {...register('email')}
                type="email"
                className="input-field"
                placeholder="you@vidyasamay.com"
                autoComplete="email"
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 mt-2"
            >
              {loading && <LoadingSpinner className="w-4 h-4" />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Demo Credentials</span>
            </div>
            <div className="space-y-2">
              {DEMO_CREDENTIALS.map((c) => (
                <button
                  key={c.email}
                  type="button"
                  onClick={() => { setValue('email', c.email); setValue('password', c.password); }}
                  className="w-full flex items-center justify-between text-left rounded-lg border border-gray-100 bg-gray-50 hover:bg-primary-50 hover:border-primary-200 px-3 py-2 transition-colors group"
                >
                  <div>
                    <div className="text-xs font-semibold text-gray-700 group-hover:text-primary-700">{c.label}</div>
                    <div className="text-[10px] text-gray-400 font-mono">{c.email}</div>
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono bg-white border border-gray-200 rounded px-1.5 py-0.5">{c.password}</div>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-400 mt-2 text-center">Click any row to auto-fill credentials</p>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          © 2024 VIDYASAMAY · NEP 2020 Compliant Platform
        </p>
      </div>
    </div>
  );
}
