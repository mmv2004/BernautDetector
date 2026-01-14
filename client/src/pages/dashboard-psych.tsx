import { LayoutShell } from "@/components/layout-shell";
import { useAnalytics } from "@/hooks/use-analytics";
import { StatsCard } from "@/components/stats-card";
import { Users, FileCheck, Activity, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";

export default function DashboardPsych() {
  const { data, isLoading } = useAnalytics();

  if (isLoading) {
    return (
      <LayoutShell>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </LayoutShell>
    );
  }

  // Mock data for charts since analytics endpoint is basic
  const chartData = [
    { name: 'Mon', completed: 4 },
    { name: 'Tue', completed: 3 },
    { name: 'Wed', completed: 7 },
    { name: 'Thu', completed: 5 },
    { name: 'Fri', completed: 8 },
    { name: 'Sat', completed: 2 },
    { name: 'Sun', completed: 1 },
  ];

  return (
    <LayoutShell>
      <div className="mb-8">
        <h1 className="text-3xl font-serif text-foreground mb-2">Welcome back, Doctor.</h1>
        <p className="text-muted-foreground">Here is an overview of your practice today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatsCard 
          title="Active Clients" 
          value={data?.activeClients || 0} 
          icon={Users}
          trend="up"
          description="+2 this week"
        />
        <StatsCard 
          title="Tests Completed" 
          value={data?.completedTests || 0} 
          icon={FileCheck}
          trend="up"
          description="Total assessments"
        />
        <StatsCard 
          title="Pending Review" 
          value={3} 
          icon={Activity}
          trend="neutral"
          description="Requires attention"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm">
          <CardHeader>
            <CardTitle>Assessment Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                  <Tooltip 
                    cursor={{fill: '#F3F4F6'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}} 
                  />
                  <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data?.recentActivity?.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent activity.</p>
              ) : (
                data?.recentActivity?.slice(0, 5).map((activity: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 pb-3 border-b border-border/50 last:border-0 last:pb-0">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600">
                      <FileCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">New test completed</p>
                      <p className="text-xs text-muted-foreground">
                         {format(new Date(), "MMM d, h:mm a")}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-border">
              <button className="flex items-center gap-2 text-sm text-primary font-medium hover:underline">
                <UserPlus className="w-4 h-4" />
                Invite new client
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
