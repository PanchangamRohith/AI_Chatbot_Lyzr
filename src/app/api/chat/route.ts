
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// Helper to generate a session ID if one isn't provided 
export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { messages, sessionId } = body;

        console.log('--- API Request Received ---');
        console.log('Incoming Session ID:', sessionId);
        console.log('Incoming Messages Count:', messages?.length);

        if (!messages || messages.length === 0) {
            return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
        }

        const lastMessage = messages[messages.length - 1];
        const userMessageContent = lastMessage.content;

        const lyzrApiKey = process.env.LYZR_API_KEY;
        const lyzrAgentId = process.env.LYZR_AGENT_ID;

        if (!lyzrApiKey || !lyzrAgentId) {
            console.error('Missing Lyzr Env Vars');
            return NextResponse.json({ error: 'Lyzr configuration missing' }, { status: 500 });
        }

        // Ensure we have a session ID
        let currentSessionId = sessionId;
        if (!currentSessionId) {
            console.log('No Session ID provided, generating one on server...');
            currentSessionId = crypto.randomUUID();
        }

        console.log('Using Session ID:', currentSessionId);

        const payload: any = {
            agent_id: lyzrAgentId,
            user_id: 'default-user',
            message: userMessageContent,
            session_id: currentSessionId,
        };

        console.log('Lyzr Payload:', JSON.stringify(payload, null, 2));

        // 2. Call Lyzr API
        const lyzrResponse = await fetch('https://agent-prod.studio.lyzr.ai/v3/inference/chat/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': lyzrApiKey,
            },
            body: JSON.stringify(payload),
        });

        if (!lyzrResponse.ok) {
            const errorText = await lyzrResponse.text();
            console.error('Lyzr API Error Response:', errorText);

            // Log Lyzr API error to Supabase
            try {
                await supabase.from('logs').insert({
                    event: 'Lyzr API Error',
                    details: errorText,
                    session_id: currentSessionId
                });
            } catch (ignore) { console.error('Failed to log API error to Supabase'); }

            return NextResponse.json({ error: 'Failed to fetch from Lyzr', details: errorText }, { status: 500 });
        }

        const lyzrData = await lyzrResponse.json();
        console.log('Lyzr Success Response:', JSON.stringify(lyzrData, null, 2));

        const returnedSessionId = lyzrData.session_id || currentSessionId;
        const aiResponseContent = lyzrData.response || "";

        // 3. Save to Supabase (User Message & AI Message & Logs)
        if (returnedSessionId) {
            // Save User Message
            console.log('Saving User Message to Supabase...');
            const { error: userMsgError } = await supabase
                .from('messages')
                .insert({
                    session_id: returnedSessionId,
                    role: 'user',
                    content: userMessageContent,
                });

            if (userMsgError) {
                console.error('Supabase Error (User):', userMsgError);
                await supabase.from('logs').insert({ event: 'Supabase Error (User)', details: JSON.stringify(userMsgError), session_id: returnedSessionId });
            }

            // Save AI Message
            console.log('Saving AI Message to Supabase...');
            const { error: aiMsgError } = await supabase
                .from('messages')
                .insert({
                    session_id: returnedSessionId,
                    role: 'assistant',
                    content: aiResponseContent,
                });

            if (aiMsgError) {
                console.error('Supabase Error (AI):', aiMsgError);
                await supabase.from('logs').insert({ event: 'Supabase Error (AI)', details: JSON.stringify(aiMsgError), session_id: returnedSessionId });
            }

            // Log successful interaction
            await supabase.from('logs').insert({ event: 'Chat Interaction', details: 'Message exchange successful', session_id: returnedSessionId });
        }

        return NextResponse.json({
            id: returnedSessionId, // Use as the message ID or just pass session ID back
            role: 'assistant',
            content: aiResponseContent,
            sessionId: returnedSessionId
        });

    } catch (error: any) {
        console.error('API System Error:', error);

        // Log system error
        try {
            await supabase.from('logs').insert({ event: 'API System Error', details: error.message || JSON.stringify(error) });
        } catch (ignore) { }

        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
