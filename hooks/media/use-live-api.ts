/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/**
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useEffect, useRef, useState } from 'react';
import { Modality, LiveServerToolCall } from '@google/genai';
import {
  useLogStore,
  useSettings,
  useTools,
  useTimerStore,
  useKnowledgeBaseStore,
} from '@/lib/state';
import { GenAILiveClient } from '@/lib/genai-live-client';
import { AudioRecorder } from '@/lib/audio-recorder';
import { audioContext, playAudioCue } from '@/lib/utils';
import { AudioStreamer } from '@/lib/audio-streamer';
import { AUDIO_CUES } from '@/lib/constants';

export type UseLiveApiResults = {
  sendMessage: (message: string) => void;
  startListening: () => void;
  stopListening: () => void;
  isLoading: boolean;
  isConnected: boolean;
  isListening: boolean;
  micVolume: number;
  micPermission: 'prompt' | 'granted' | 'denied';
  client: GenAILiveClient | null;
};

export function useLiveApi({
  apiKey,
}: {
  apiKey: string;
}): UseLiveApiResults {
  const { model, systemPrompt, voice } = useSettings();
  const { tools } = useTools();
  const { documents } = useKnowledgeBaseStore();
  const { addTurn, updateLastTurn } = useLogStore.getState();
  const startTimer = useTimerStore(state => state.startTimer);

  const [finalSystemPrompt, setFinalSystemPrompt] = useState(systemPrompt);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const [micPermission, setMicPermission] = useState<
    'prompt' | 'granted' | 'denied'
  >('prompt');
  const [client, setClient] = useState<GenAILiveClient | null>(null);

  const recorderRef = useRef<AudioRecorder | null>(null);
  const streamerRef = useRef<AudioStreamer | null>(null);
  const userTurnTextRef = useRef('');

  useEffect(() => {
    const enabledDocs = documents.filter(doc => doc.isEnabled);
    if (enabledDocs.length === 0) {
      setFinalSystemPrompt(systemPrompt);
      return;
    }

    const knowledgeBaseContent = enabledDocs
      .map(doc => `DOCUMENT: ${doc.title}\nCONTENT:\n${doc.content}`)
      .join('\n---\n');

    const combinedPrompt = `${systemPrompt}\n\n---\nADDITIONAL KNOWLEDGE BASE:\nUse the following documents to inform your responses.\n\n${knowledgeBaseContent}`;
    setFinalSystemPrompt(combinedPrompt);
  }, [systemPrompt, documents]);

  useEffect(() => {
    const checkMicPermission = async () => {
      if (!navigator.permissions) {
        console.warn('Permissions API not supported.');
        return;
      }
      try {
        const permissionStatus = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        setMicPermission(permissionStatus.state);
        permissionStatus.onchange = () => {
          setMicPermission(permissionStatus.state);
        };
      } catch (e) {
        console.error('Could not query microphone permission:', e);
      }
    };
    checkMicPermission();
  }, []);

  useEffect(() => {
    const newClient = new GenAILiveClient(apiKey, model);
    setClient(newClient);

    const enabledTools = tools
      .filter(tool => tool.isEnabled)
      .map(tool => ({
        functionDeclarations: [
          {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          },
        ],
      }));

    newClient.on('open', () => setIsConnected(true));
    newClient.on('close', () => setIsConnected(false));
    newClient.on('error', e =>
      addTurn({
        role: 'system',
        text: `Error: ${e.message}`,
        isFinal: true,
      }),
    );

    newClient.on('inputTranscription', (text, isFinal) => {
      userTurnTextRef.current += text;
      if (isFinal && userTurnTextRef.current.trim()) {
        addTurn({ role: 'user', text: userTurnTextRef.current, isFinal: true });
        userTurnTextRef.current = ''; // Reset for next turn
      }
    });

    let agentTurnActive = false;
    newClient.on('content', content => {
      if (content.modelTurn?.parts) {
        const textPart = content.modelTurn.parts.find(p => p.text);
        if (textPart?.text) {
          if (!agentTurnActive) {
            addTurn({ role: 'agent', text: '', isFinal: false });
            agentTurnActive = true;
          }
          updateLastTurn({ text: textPart.text });
        }
      }
    });

    newClient.on('audio', audioBuffer => {
      streamerRef.current?.addPCM16(new Uint8Array(audioBuffer));
    });

    newClient.on('toolcall', (toolCall: LiveServerToolCall) => {
      updateLastTurn({ toolUseRequest: toolCall });

      for (const fc of toolCall.functionCalls) {
        let result = 'Function executed successfully.';
        let sessionType:
          | 'breathing'
          | 'meditation'
          | 'affirmation'
          | 'visualization'
          | undefined;
        let sessionDetails = '';
        let duration: number | undefined;

        if (fc.name === 'start_breathing_exercise') {
          duration = fc.args.duration_seconds || 60;
          sessionType = 'breathing';
          sessionDetails = `Breathing exercise for ${duration} seconds.`;
          result = `Starting a ${duration} second breathing exercise.`;
        } else if (fc.name === 'guided_meditation') {
          const topic = fc.args.topic || 'general';
          duration = 300; // 5 minutes default
          sessionType = 'meditation';
          sessionDetails = `Guided meditation on ${topic} for 5 minutes.`;
          result = `Let's begin a guided meditation on ${topic}.`;
        } else if (fc.name === 'set_positive_affirmation') {
          sessionType = 'affirmation';
          sessionDetails = `Affirmation: ${fc.args.affirmation_text}`;
          duration = 15; // 15 second timer for affirmations
          result = `Let's focus on the affirmation: ${fc.args.affirmation_text}`;
        } else if (fc.name === 'guided_visualization') {
          const theme = fc.args.theme || 'a peaceful place';
          duration = 180; // 3 minutes default
          sessionType = 'visualization';
          sessionDetails = `Guided visualization of ${theme} for 3 minutes.`;
          result = `Let's visualize ${theme}.`;
        }

        if (sessionType && duration) {
          playAudioCue(AUDIO_CUES.TOOL_USE);
          startTimer(duration, {
            type: sessionType,
            details: sessionDetails,
          });
        }

        newClient.sendToolResponse({
          functionResponses: [
            {
              id: fc.id,
              name: fc.name,
              response: { result },
            },
          ],
        });
      }
    });

    newClient.on('turncomplete', () => {
      updateLastTurn({ isFinal: true });
      agentTurnActive = false;
      setIsLoading(false);
    });

    const initializeAndConnect = async () => {
      const aContext = await audioContext({ sampleRate: 24000 });
      streamerRef.current = new AudioStreamer(aContext);
      recorderRef.current = new AudioRecorder();
      recorderRef.current.on('volume', (volume: number) => {
        setMicVolume(volume);
      });

      await newClient.connect({
        systemInstruction: finalSystemPrompt,
        tools: enabledTools.length > 0 ? enabledTools : undefined,
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
        inputAudioTranscription: {},
      });
    };

    initializeAndConnect();

    return () => {
      newClient.disconnect();
      recorderRef.current?.stop();
    };
  }, [
    apiKey,
    model,
    finalSystemPrompt,
    tools,
    voice,
    addTurn,
    updateLastTurn,
    startTimer,
  ]);

  const sendMessage = (message: string) => {
    if (!isConnected || !client) return;
    addTurn({ role: 'user', text: message, isFinal: true });
    setIsLoading(true);
    client.send([{ text: message }]);
  };

  const startListening = async () => {
    if (!isConnected || !recorderRef.current || isListening || !client) return;

    if (micPermission === 'denied') {
      addTurn({
        role: 'system',
        text: 'Microphone permission is denied. Please grant permission in your browser settings to use voice input.',
        isFinal: true,
      });
      return;
    }

    try {
      playAudioCue(AUDIO_CUES.MIC_ON);
      await streamerRef.current?.resume();
      await recorderRef.current.start();
      setMicPermission('granted');
      recorderRef.current.on('data', (data: string) => {
        client.sendRealtimeInput([
          { mimeType: 'audio/pcm;rate=16000', data },
        ]);
      });
      setIsListening(true);
    } catch (e) {
      console.error('Failed to start listening:', e);
      let errorMessage = `Error starting microphone: ${(e as Error).message}`;
      if ((e as Error).name === 'NotAllowedError') {
        errorMessage =
          'Microphone permission was denied. To use your microphone, please allow access in your browser settings.';
        setMicPermission('denied');
      } else if ((e as Error).name === 'NotFoundError') {
        errorMessage =
          'No microphone was found. Please ensure a microphone is connected and enabled.';
      } else if ((e as Error).name === 'NotReadableError') {
        errorMessage =
          'The microphone is already in use by another application. Please close the other application and try again.';
      }
      addTurn({
        role: 'system',
        text: errorMessage,
        isFinal: true,
      });
    }
  };

  const stopListening = () => {
    if (!isListening || !recorderRef.current) return;
    playAudioCue(AUDIO_CUES.MIC_OFF);
    recorderRef.current.stop();
    recorderRef.current.off('data');
    setIsListening(false);
    setMicVolume(0);
  };

  return {
    client,
    sendMessage,
    startListening,
    stopListening,
    isLoading,
    isConnected,
    isListening,
    micVolume,
    micPermission,
  };
}