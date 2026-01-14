import { LayoutShell } from "@/components/layout-shell";
import { useAssignments } from "@/hooks/use-assignments";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, ArrowRight, CheckCircle2, CircleDashed } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardClient() {
  const { data: assignments, isLoading } = useAssignments();

  return (
    <LayoutShell>
      <div className="mb-8">
        <h1 className="text-3xl font-serif text-foreground mb-2">My Assessments</h1>
        <p className="text-muted-foreground">Complete the assigned tests to help us understand your condition better.</p>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <CircleDashed className="w-5 h-5 text-primary" />
          Pending Tests
        </h2>
        
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : assignments?.filter((a: any) => a.status !== 'completed').length === 0 ? (
          <Card className="bg-muted/30 border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center h-40">
              <CheckCircle2 className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-muted-foreground font-medium">You're all caught up! No pending tests.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {assignments?.filter((a: any) => a.status !== 'completed').map((assignment: any) => (
              <Card key={assignment.id} className="hover-card border-l-4 border-l-primary overflow-hidden">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <Badge variant={assignment.status === 'new' ? 'default' : 'secondary'} className="mb-2">
                      {assignment.status === 'new' ? 'New' : 'In Progress'}
                    </Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(assignment.assignedAt), 'MMM d')}
                    </span>
                  </div>
                  <CardTitle>{assignment.test.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{assignment.test.description}</CardDescription>
                </CardHeader>
                <CardFooter>
                  <Link href={`/test/${assignment.id}/play`}>
                    <Button className="w-full group">
                      Start Assessment
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        <div className="pt-8">
          <h2 className="text-xl font-bold flex items-center gap-2 mb-6">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            Completed History
          </h2>
          
          <div className="bg-white rounded-xl border border-border shadow-sm divide-y">
            {assignments?.filter((a: any) => a.status === 'completed').map((assignment: any) => (
              <div key={assignment.id} className="p-4 flex items-center justify-between hover:bg-muted/20 transition-colors">
                <div>
                  <h3 className="font-semibold text-foreground">{assignment.test.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    Completed on {format(new Date(assignment.completedAt), 'MMMM d, yyyy')}
                  </p>
                </div>
                <Link href={`/test/${assignment.id}/results`}>
                  <Button variant="outline" size="sm">View Results</Button>
                </Link>
              </div>
            ))}
            {assignments?.filter((a: any) => a.status === 'completed').length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No completed tests yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
