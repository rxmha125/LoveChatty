-- Create profiles table for the two users
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password text NOT NULL,
  display_name text NOT NULL,
  online_status boolean DEFAULT false,
  last_seen timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- Insert the two users
INSERT INTO public.profiles (username, password, display_name) VALUES
  ('suha', 'i love you', 'Suha'),
  ('rx', 'i love you 2', 'Rx');

-- Create messages table
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  receiver_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content text,
  file_url text,
  file_type text,
  created_at timestamp with time zone DEFAULT now(),
  read_at timestamp with time zone,
  status text DEFAULT 'sent',
  reply_to_id uuid REFERENCES public.messages(id) ON DELETE SET NULL
);

-- Create reactions table
CREATE TABLE public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES public.messages(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  emoji text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(message_id, user_id)
);

-- Create chat settings table
CREATE TABLE public.chat_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  theme text DEFAULT 'default',
  custom_nickname text,
  emoji text DEFAULT '😊',
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id)
);

-- Create storage bucket for file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-files', 'chat-files', true);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_settings ENABLE ROW LEVEL SECURITY;

-- Public access policies (since it's just two users)
CREATE POLICY "Public access to profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access to messages" ON public.messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access to reactions" ON public.message_reactions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access to settings" ON public.chat_settings FOR ALL USING (true) WITH CHECK (true);

-- Storage policies
CREATE POLICY "Public access to chat files"
ON storage.objects FOR ALL
USING (bucket_id = 'chat-files')
WITH CHECK (bucket_id = 'chat-files');

-- Enable realtime for messages and profiles
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;

-- Create indexes for better performance
CREATE INDEX idx_messages_sender ON public.messages(sender_id);
CREATE INDEX idx_messages_receiver ON public.messages(receiver_id);
CREATE INDEX idx_messages_created ON public.messages(created_at DESC);
CREATE INDEX idx_reactions_message ON public.message_reactions(message_id);