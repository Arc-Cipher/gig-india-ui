import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import axios from 'axios';

type Role = 'CLIENT' | 'FREELANCER';

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [role, setRole] = useState<Role>('CLIENT');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = 'Required';
    if (!form.email.trim()) errs.email = 'Required';
    if (form.password.length < 8) errs.password = 'Minimum 8 characters';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setApiError('');
    setLoading(true);
    try {
      const data = await authApi.register({ ...form, role });
      setAuth(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const body = err.response?.data;
        if (body?.fieldErrors) setErrors(body.fieldErrors);
        else setApiError(body?.message ?? 'Registration failed');
      } else {
        setApiError('Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-page--register flex min-h-[calc(100vh-56px)] items-center justify-center px-4 py-10">
      <div className="auth-page__panel w-full max-w-md">
        <div className="mb-8">
          <h1 className="text-xl font-semibold text-neutral-900">Create an account</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Already registered?{' '}
            <Link to="/login" className="text-neutral-900 font-medium underline underline-offset-2">
              Sign in
            </Link>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Role picker */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-neutral-700">I want to</p>
            <div className="flex rounded-md border border-neutral-300 overflow-hidden">
              {(['CLIENT', 'FREELANCER'] as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={cn(
                    'role-choice flex-1 py-2 text-xs font-medium transition-colors',
                    role === r
                      ? 'role-choice--active bg-emerald-800 text-white'
                      : 'bg-white text-neutral-600 hover:bg-neutral-50'
                  )}
                >
                  {r === 'CLIENT' ? 'Hire talent' : 'Offer services'}
                </button>
              ))}
            </div>
          </div>

          {apiError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {apiError}
            </div>
          )}

          <Input
            label="Full name"
            value={form.fullName}
            onChange={set('fullName')}
            error={errors.fullName}
            placeholder="Jane Doe"
            autoComplete="name"
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={set('email')}
            error={errors.email}
            placeholder="jane@example.com"
            autoComplete="email"
          />
          <Input
            label="Phone (optional)"
            type="tel"
            value={form.phone}
            onChange={set('phone')}
            placeholder="+91 98000 00000"
            autoComplete="tel"
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={set('password')}
            error={errors.password}
            hint="Minimum 8 characters"
            autoComplete="new-password"
          />

          <Button type="submit" loading={loading} fullWidth className="mt-2">
            Create account
          </Button>

          <p className="text-center text-xs text-neutral-400">
            By continuing you agree to our terms of service.
          </p>
        </form>
      </div>
    </div>
  );
}
