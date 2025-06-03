'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from '@/hooks/useTranslation';

const supportFormSchema = (t: (key: string) => string) => z.object({
  name: z.string().min(2, { message: t('SupportPage.formError.nameMin') }),
  email: z.string().email({ message: t('SupportPage.formError.emailInvalid') }),
  subject: z.string().min(5, { message: t('SupportPage.formError.subjectMin') }),
  message: z.string().min(10, { message: t('SupportPage.formError.messageMin') }),
});

type SupportFormValues = z.infer<ReturnType<typeof supportFormSchema>>;

export default function SupportPage() {
  const t = useTranslation();
  const { toast } = useToast();
  const currentFormSchema = supportFormSchema(t); // Get schema with current t function

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<SupportFormValues>({
    resolver: zodResolver(currentFormSchema),
  });

  const onSubmit: SubmitHandler<SupportFormValues> = async (data) => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    console.log("Support Request Submitted:", data);
    toast({
      title: t('SupportPage.toastSuccessTitle'),
      description: t('SupportPage.toastSuccessDescription'),
    });
    reset();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">{t('SupportPage.title')}</h1>
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>{t('SupportPage.submitTicketCardTitle')}</CardTitle>
          <CardDescription>
            {t('SupportPage.submitTicketCardDescription')}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">{t('SupportPage.fullNameLabel')}</Label>
                <Input 
                  id="name" 
                  placeholder={t('SupportPage.fullNamePlaceholder')}
                  {...register("name")} 
                  aria-invalid={errors.name ? "true" : "false"}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t('SupportPage.emailLabel')}</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder={t('SupportPage.emailPlaceholder')}
                  {...register("email")}
                  aria-invalid={errors.email ? "true" : "false"}
                />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">{t('SupportPage.subjectLabel')}</Label>
              <Input 
                id="subject" 
                placeholder={t('SupportPage.subjectPlaceholder')}
                {...register("subject")}
                aria-invalid={errors.subject ? "true" : "false"}
              />
              {errors.subject && <p className="text-sm text-destructive">{errors.subject.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">{t('SupportPage.messageLabel')}</Label>
              <Textarea
                id="message"
                placeholder={t('SupportPage.messagePlaceholder')}
                className="min-h-[150px]"
                {...register("message")}
                aria-invalid={errors.message ? "true" : "false"}
              />
              {errors.message && <p className="text-sm text-destructive">{errors.message.message}</p>}
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting} size="lg" className="ml-auto">
              {isSubmitting ? (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <Send className="mr-2 h-5 w-5" />
              )}
              {t('SupportPage.sendButton')}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
