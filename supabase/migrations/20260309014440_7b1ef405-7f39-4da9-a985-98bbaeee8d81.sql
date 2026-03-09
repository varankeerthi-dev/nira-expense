CREATE TABLE public.user_savings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    month TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    type TEXT NOT NULL DEFAULT 'cash',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_savings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own savings" 
ON public.user_savings 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own savings" 
ON public.user_savings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own savings" 
ON public.user_savings 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own savings" 
ON public.user_savings 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE TRIGGER update_user_savings_updated_at
BEFORE UPDATE ON public.user_savings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();