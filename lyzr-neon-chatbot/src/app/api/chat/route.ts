import { NextResponse } from 'next/server';
import { db } from '@/db';
import { messages, logs } from '@/db/schema';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { messages: chatMessages, sessionId, lyzrApiKey } = body;

        console.log('--- API Request Received ---');
        console.log('Incoming Session ID:', sessionId);
        console.log('Incoming Messages Count:', chatMessages?.length);

        if (!chatMessages || chatMessages.length === 0) {
            return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
        }

        const lastMessage = chatMessages[chatMessages.length - 1];
        const userMessageContent = lastMessage.content;

        // User provides API key only
        if (!lyzrApiKey) {
            console.error('Missing Lyzr API key in request');
            return NextResponse.json({ error: 'Lyzr API key is missing in settings' }, { status: 400 });
        }

        // Agent ID comes from server environment
        const lyzrAgentId = process.env.LYZR_AGENT_ID;
        if (!lyzrAgentId) {
            console.error('Missing LYZR_AGENT_ID in environment variables');
            return NextResponse.json({ error: 'Server configuration error. Contact administrator.' }, { status: 500 });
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

        // Call Lyzr API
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

            // Log Lyzr API error to Neon
            try {
                await db.insert(logs).values({
                    event: 'Lyzr API Error',
                    details: errorText,
                    sessionId: currentSessionId
                });
            } catch (ignore) {
                console.error('Failed to log API error to Neon');
            }

            return NextResponse.json({ error: 'Failed to fetch from Lyzr', details: errorText }, { status: 500 });
        }

        const lyzrData = await lyzrResponse.json();
        console.log('Lyzr Success Response:', JSON.stringify(lyzrData, null, 2));

        const returnedSessionId = lyzrData.session_id || currentSessionId;
        const aiResponseContent = lyzrData.response || "";

        // Save to Neon (User Message & AI Message & Logs)
        if (returnedSessionId) {
            // Save User Message
            console.log('Saving User Message to Neon...');
            try {
                await db.insert(messages).values({
                    sessionId: returnedSessionId,
                    role: 'user',
                    content: userMessageContent,
                });
            } catch (error: any) {
                console.error('Neon Error (User):', error);
                await db.insert(logs).values({
                    event: 'Neon Error (User)',
                    details: JSON.stringify(error),
                    sessionId: returnedSessionId
                });
            }

            // Save AI Message
            console.log('Saving AI Message to Neon...');
            try {
                await db.insert(messages).values({
                    sessionId: returnedSessionId,
                    role: 'assistant',
                    content: aiResponseContent,
                });
            } catch (error: any) {
                console.error('Neon Error (AI):', error);
                await db.insert(logs).values({
                    event: 'Neon Error (AI)',
                    details: JSON.stringify(error),
                    sessionId: returnedSessionId
                });
            }

            // Log successful interaction
            await db.insert(logs).values({
                event: 'Chat Interaction',
                details: 'Message exchange successful',
                sessionId: returnedSessionId
            });
        }

        return NextResponse.json({
            id: returnedSessionId,
            role: 'assistant',
            content: aiResponseContent,
            sessionId: returnedSessionId
        });

    } catch (error: any) {
        console.error('API System Error:', error);

        // Log system error
        try {
            await db.insert(logs).values({
                event: 'API System Error',
                details: error.message || JSON.stringify(error)
            });
        } catch (ignore) { }

        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
