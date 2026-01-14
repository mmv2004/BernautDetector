import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useAssignment, useSubmitAssignment } from "@/hooks/use-assignments";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, CheckCircle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function TestPlayer() {
  const [, params] = useRoute("/test/:id/play");
  const assignmentId = Number(params?.id);
  const [, setLocation] = useLocation();

  const { data: assignment, isLoading } = useAssignment(assignmentId);
  const submitMutation = useSubmitAssignment();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, { value: number; optionId?: number }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if completed
  useEffect(() => {
    if (assignment?.status === 'completed') {
      setLocation(`/test/${assignmentId}/results`);
    }
  }, [assignment, assignmentId, setLocation]);

  if (isLoading || !assignment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const questions = assignment.test.questions.sort((a: any, b: any) => a.order - b.order);
  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex) / questions.length) * 100;

  const handleAnswer = (value: string) => {
    // Small delay for UX
    setTimeout(() => {
      const option = currentQuestion.options.find((o: any) => o.value.toString() === value);
      
      setAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: {
          value: Number(value),
          optionId: option?.id
        }
      }));

      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      }
    }, 250);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const formattedAnswers = Object.entries(answers).map(([qId, ans]) => ({
      questionId: Number(qId),
      value: ans.value,
      selectedOptionId: ans.optionId
    }));

    try {
      await submitMutation.mutateAsync({ id: assignmentId, answers: formattedAnswers });
      setLocation(`/test/${assignmentId}/results`);
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
    }
  };

  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const hasAnsweredCurrent = answers[currentQuestion.id] !== undefined;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center pt-20 px-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8 space-y-2">
          <div className="flex justify-between text-sm font-medium text-muted-foreground">
            <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
            <span>{Math.round(progress)}% Completed</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-lg border-none overflow-hidden">
              <div className="h-2 bg-primary w-full" />
              <CardContent className="p-8">
                <h2 className="text-2xl font-serif font-bold text-slate-800 mb-8 leading-relaxed">
                  {currentQuestion.text}
                </h2>

                <RadioGroup 
                  onValueChange={handleAnswer} 
                  className="space-y-4"
                  value={answers[currentQuestion.id]?.value.toString()}
                >
                  {currentQuestion.options.sort((a: any, b: any) => a.order - b.order).map((option: any) => (
                    <div key={option.id} className="relative">
                      <RadioGroupItem 
                        value={option.value.toString()} 
                        id={`opt-${option.id}`} 
                        className="peer sr-only" 
                      />
                      <Label
                        htmlFor={`opt-${option.id}`}
                        className="flex items-center p-4 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 peer-checked:bg-primary/5 peer-checked:border-primary peer-checked:text-primary transition-all duration-200 text-base font-normal"
                      >
                        <div className="w-5 h-5 rounded-full border border-slate-300 mr-3 peer-checked:border-primary peer-checked:bg-primary flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full bg-white opacity-0 peer-checked:opacity-100" />
                        </div>
                        {option.text}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex justify-between">
          <Button 
            variant="ghost" 
            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
          >
            Previous
          </Button>

          {isLastQuestion ? (
            <Button 
              onClick={handleSubmit} 
              disabled={!hasAnsweredCurrent || isSubmitting}
              className="px-8 shadow-lg shadow-primary/20"
            >
              {isSubmitting ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              Submit Assessment
            </Button>
          ) : (
            <Button 
              onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
              disabled={!hasAnsweredCurrent}
              variant="outline"
            >
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
