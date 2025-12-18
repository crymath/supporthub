import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { LoginForm } from './login-form';

export const metadata = {
  title: 'Login - SupportHub',
};

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect('/portal');
  }

  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">SupportHub</h1>
          <p className="mt-2 text-gray-600">Sign in to your account</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <LoginForm />
        </div>

        <p className="text-center mt-4 text-sm text-gray-600">
          Need help? Visit our{' '}
          <a href="/help" className="link">
            Knowledge Base
          </a>
        </p>
      </div>
    </main>
  );
}
