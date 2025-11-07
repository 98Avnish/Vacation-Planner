export const metadata = {
  title: 'Attendance • Rolling 12 Weeks',
  description: 'Full-feature attendance with JSON persistence',
};

import '../styles/globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
