import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPsych from "@/pages/dashboard-psych";
import DashboardClient from "@/pages/dashboard-client";
import TestPlayer from "@/pages/test-player";
import ResultsView from "@/pages/results-view";

function ProtectedRoute({ component: Component, allowedRoles }: { component: any, allowedRoles: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Redirect to={user.role === 'psychologist' ? '/dashboard' : '/client/dashboard'} />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      
      {/* Psychologist Routes */}
      <Route path="/dashboard">
        <ProtectedRoute component={DashboardPsych} allowedRoles={['psychologist']} />
      </Route>
      <Route path="/tests">
        <ProtectedRoute component={() => <div>Tests Library (Use DashboardPsych for demo)</div>} allowedRoles={['psychologist']} />
      </Route>
      <Route path="/clients">
        <ProtectedRoute component={() => <div>Clients List (Use DashboardPsych for demo)</div>} allowedRoles={['psychologist']} />
      </Route>
      <Route path="/analytics">
        <ProtectedRoute component={DashboardPsych} allowedRoles={['psychologist']} />
      </Route>

      {/* Client Routes */}
      <Route path="/client/dashboard">
        <ProtectedRoute component={DashboardClient} allowedRoles={['client']} />
      </Route>
      <Route path="/client/tests">
        <ProtectedRoute component={DashboardClient} allowedRoles={['client']} />
      </Route>
      <Route path="/test/:id/play">
        <ProtectedRoute component={TestPlayer} allowedRoles={['client']} />
      </Route>
      <Route path="/test/:id/results">
        <ProtectedRoute component={ResultsView} allowedRoles={['client', 'psychologist']} />
      </Route>
      <Route path="/client/results">
        <ProtectedRoute component={DashboardClient} allowedRoles={['client']} />
      </Route>

      {/* Redirect root based on auth */}
      <Route path="/">
        {() => <Redirect to="/login" />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
