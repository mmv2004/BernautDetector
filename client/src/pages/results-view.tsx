import { LayoutShell } from "@/components/layout-shell";
import { useAssignment } from "@/hooks/use-assignments";
import { useRoute } from "wouter";
import { Loader2, AlertTriangle, CheckCircle, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { Button } from "@/components/ui/button";

export default function ResultsView() {
  const [, params] = useRoute("/test/:id/results");
  const id = Number(params?.id);
  const { data: assignment, isLoading } = useAssignment(id);

  if (isLoading || !assignment) {
    return (
      <LayoutShell>
        <div className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </LayoutShell>
    );
  }

  // Mock data transformation - in real app this comes from backend results table
  const resultsData = assignment.results?.map((r: any) => ({
    scale: r.scaleId ? assignment.test.scales.find((s: any) => s.id === r.scaleId)?.name : 'Total',
    score: r.score,
    fullMark: 100 // assuming normalized scores
  })) || [];

  const getInterpretation = (score: number) => {
    if (score > 75) return { level: 'High', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' };
    if (score > 40) return { level: 'Moderate', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' };
    return { level: 'Low', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' };
  };

  return (
    <LayoutShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Assessment Results</h1>
            <p className="text-muted-foreground">{assignment.test.title} • Completed on {new Date(assignment.completedAt).toLocaleDateString()}</p>
          </div>
          <Button variant="outline" onClick={() => window.print()}>Print Report</Button>
        </div>

        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800">Note</AlertTitle>
          <AlertDescription className="text-blue-700">
            This report provides an indication of your current state. It is not a clinical diagnosis. Please consult with a specialist for a comprehensive evaluation.
          </AlertDescription>
        </Alert>

        <div className="grid md:grid-cols-2 gap-8">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Score Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={resultsData} layout="vertical">
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis dataKey="scale" type="category" width={150} tick={{fontSize: 12}} />
                    <Tooltip cursor={{fill: 'transparent'}} />
                    <Bar dataKey="score" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Profile Radar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={resultsData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="scale" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.4} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-serif font-bold">Detailed Interpretation</h2>
          {resultsData.map((result: any, i: number) => {
            const status = getInterpretation(result.score);
            return (
              <Card key={i} className={`border-l-4 ${status.border} shadow-sm`}>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>{result.scale}</CardTitle>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${status.bg} ${status.color}`}>
                      {status.level} ({result.score}/100)
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600 leading-relaxed">
                    A score in this range suggests {status.level.toLowerCase()} levels of burnout symptoms related to this scale. 
                    {status.level === 'High' && " Immediate attention to work-life balance and stress management strategies is recommended."}
                    {status.level === 'Moderate' && " Monitoring stress levels and implementing preventative measures is advised."}
                    {status.level === 'Low' && " Your current state appears stable, continue maintaining healthy boundaries."}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </LayoutShell>
  );
}
