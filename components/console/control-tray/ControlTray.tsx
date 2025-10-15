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
 * See the License for the apecific language governing permissions and
 * limitations under the License.
 */

import cn from 'classnames';
import React, { ReactNode, useState } from 'react';
import {
  useSettings,
  useTools,
  useLogStore,
  useAudioSettings,
  SOUNDS,
  useProgressStore,
  MindfulnessSession,
  ProgressState,
} from '@/lib/state';

import { useLiveAPIContext } from '../../../contexts/LiveAPIContext';
import Modal from '../../Modal';

const BackgroundSoundControl = () => {
  const {
    selectedSound,
    isPlaying,
    volume,
    setSelectedSound,
    toggleIsPlaying,
    setVolume,
  } = useAudioSettings();

  const handleSoundChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedSound(e.target.value);
  };

  return (
    <div className="background-sound-control">
      <span className="icon">music_note</span>
      <select
        value={selectedSound}
        onChange={handleSoundChange}
        aria-label="Select background sound"
      >
        {SOUNDS.map(sound => (
          <option key={sound.name} value={sound.url}>
            {sound.name}
          </option>
        ))}
      </select>
      {selectedSound && (
        <button
          onClick={toggleIsPlaying}
          className="sound-play-pause"
          aria-label={isPlaying ? 'Pause sound' : 'Play sound'}
        >
          <span className="icon">{isPlaying ? 'pause' : 'play_arrow'}</span>
        </button>
      )}
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={volume}
        onChange={e => setVolume(parseFloat(e.target.value))}
        aria-label="Background sound volume"
      />
    </div>
  );
};

const ProgressModal = ({ onClose }: { onClose: () => void }) => {
  const sessions = useProgressStore((state: ProgressState) => state.sessions);

  const groupedByDay = sessions.reduce(
    (acc, session) => {
      const sessionDate = new Date(session.date);
      const today = new Date();
      const diffDays = Math.floor(
        (today.getTime() - sessionDate.getTime()) / (1000 * 3600 * 24)
      );

      if (diffDays < 7) {
        const dateKey = sessionDate.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        });
        if (!acc[dateKey]) {
          acc[dateKey] = [];
        }
        acc[dateKey].push(session);
      }
      return acc;
    },
    {} as Record<string, MindfulnessSession[]>
  );

  return (
    <Modal onClose={onClose}>
      <div className="progress-modal">
        <h2>Your Progress (Last 7 Days)</h2>
        <div className="progress-content">
          {Object.keys(groupedByDay).length > 0 ? (
            Object.entries(groupedByDay).map(([date, daySessions]) => {
              // FIX: Cast `daySessions` as its correct type to resolve `reduce` on `unknown` type error.
              const counts = (daySessions as MindfulnessSession[]).reduce(
                (acc, s) => {
                  acc[s.type] = (acc[s.type] || 0) + 1;
                  return acc;
                },
                {} as Record<string, number>
              );
              return (
                <div key={date} className="progress-day">
                  <h3>{date}</h3>
                  <div className="progress-bars">
                    {Object.entries(counts).map(([type, count]) => (
                      <div key={type} className="progress-bar-container">
                        <span className="progress-label">
                          {type} ({count})
                        </span>
                        <div className="progress-bar">
                          <div
                            className={`progress-bar-fill type-${type}`}
                            // FIX: Cast `count` to number to allow arithmetic operation.
                            style={{ width: `${(count as number) * 20}px` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="no-progress">
              No mindfulness sessions recorded in the last 7 days. Start an
              exercise to see your progress!
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};

export type ControlTrayProps = {
  children?: ReactNode;
};

function ControlTray({ children }: ControlTrayProps) {
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [textInput, setTextInput] = useState('');

  const {
    sendMessage,
    isLoading,
    isConnected,
    isListening,
    micVolume,
    micPermission,
    startListening,
    stopListening,
  } = useLiveAPIContext();

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoading && !isListening && textInput.trim()) {
      sendMessage(textInput.trim());
      setTextInput('');
    }
  };

  const handleBreathingExerciseClick = () => {
    if (!isLoading && !isListening) {
      sendMessage(`Start a 60 second breathing exercise`);
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleExportLogs = () => {
    const { systemPrompt, model } = useSettings.getState();
    const { tools } = useTools.getState();
    const { turns } = useLogStore.getState();

    const logData = {
      configuration: {
        model,
        systemPrompt,
      },
      tools,
      conversation: turns.map(turn => ({
        ...turn,
        timestamp: turn.timestamp.toISOString(),
      })),
    };

    const jsonString = JSON.stringify(logData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    a.href = url;
    a.download = `live-api-logs-${timestamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isNavDisabled = !isConnected || isLoading || isListening;

  const micIcon =
    isListening ? 'stop' : micPermission === 'denied' ? 'mic_off' : 'mic';
  const micTitle = isListening
    ? 'Stop listening'
    : micPermission === 'denied'
    ? 'Microphone permission denied. Click to see instructions.'
    : 'Start listening';

  const placeholderText = isListening
    ? 'Listening...'
    : micPermission === 'denied'
    ? 'Microphone access is denied.'
    : isConnected
    ? 'Tell me what’s on your mind…'
    : 'Connecting...';

  return (
    <>
      <section className="control-tray">
        <p className="control-tray-prompt">How are you feeling right now?</p>
        <form
          className={cn('text-input-container', { loading: isLoading })}
          onSubmit={handleTextSubmit}
        >
          <input
            type="text"
            className="text-input"
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
            placeholder={placeholderText}
            disabled={!isConnected || isLoading || isListening}
            aria-label="Text message input"
          />
          <button
            type="button"
            className={cn('mic-button', {
              listening: isListening,
              denied: micPermission === 'denied',
            })}
            disabled={!isConnected || isLoading}
            onClick={handleMicToggle}
            title={micTitle}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            style={{ '--mic-volume': micVolume } as React.CSSProperties}
          >
            <span className="icon">{micIcon}</span>
          </button>
        </form>

        <div className="secondary-controls">
          <nav className={cn('actions-nav')}>
            <button
              className={cn('action-button')}
              onClick={handleBreathingExerciseClick}
              disabled={isNavDisabled}
              aria-label="Start Breathing Exercise"
              title="Start a 60-second breathing exercise"
            >
              <span className="icon">air</span>
            </button>
            <button
              className={cn('action-button')}
              onClick={handleExportLogs}
              aria-label="Export Logs"
              title="Export session logs"
            >
              <span className="icon">download</span>
            </button>
            <button
              className={cn('action-button')}
              onClick={useLogStore.getState().clearTurns}
              aria-label="Reset Chat"
              title="Reset session logs"
            >
              <span className="icon">refresh</span>
            </button>
            <button
              className={cn('action-button')}
              onClick={() => setIsProgressModalOpen(true)}
              aria-label="View Progress"
              title="View mindfulness progress"
            >
              <span className="icon">bar_chart</span>
            </button>
            {children}
          </nav>

          <BackgroundSoundControl />
        </div>
      </section>
      {isProgressModalOpen && (
        <ProgressModal onClose={() => setIsProgressModalOpen(false)} />
      )}
    </>
  );
}

export default ControlTray;