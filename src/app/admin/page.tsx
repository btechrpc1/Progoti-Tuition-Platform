import AdminDashboard from "@/components/admin/admin-dashboard";

export const metadata = {
  title: "Admin Verification | TuitionHub",
  description: "Secure tutor achievement verification workspace.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
