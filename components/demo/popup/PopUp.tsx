/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import './PopUp.css';

interface PopUpProps {
  onClose: () => void;
}

const PopUp: React.FC<PopUpProps> = ({ onClose }) => {
  return (
    <div className="popup-overlay">
      <div className="popup-content">
        <h2>Welcome to Your Mental Live Coach</h2>
        <p>
          This is your personal space for mindfulness and growth. Start your
          session by pressing the play button and speaking.
        </p>
        <ol>
          <li>
            <span className="icon">play_circle</span>Press Play to start your
            session.
          </li>
          <li>
            <span className="icon">self_improvement</span>Speak freely about
            what's on your mind.
          </li>
          <li>
            <span className="icon">spa</span>Let your AI coach guide you.
          </li>
        </ol>
        <button onClick={onClose}>Begin Session</button>
      </div>
    </div>
  );
};

export default PopUp;