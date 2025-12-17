export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Welcome to Chat App</h1>
        <p className="text-gray-600 dark:text-gray-300 mb-8">
          A real-time chat application powered by Next.js and Supabase
        </p>
        <a
          href="/auth"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Get Started
        </a>
      </div>
    </div>
  );
}
