/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import './WelcomeScreen.css';

const WelcomeScreen: React.FC = () => {
  return (
    <div className="welcome-screen">
      <div className="welcome-content">
        <div className="title-container">
          <span className="welcome-icon">spa</span>
          <div className="title-selector">
            <h2>Mental Live Coach</h2>
          </div>
        </div>
        <p>
          I'm here to listen and guide you. Press the record button to begin.
        </p>
        <div className="example-prompts">
          <div className="prompt">"I'm feeling stressed today."</div>
          <div className="prompt">"I'd like to meditate on gratitude."</div>
          <div className="prompt">"Guide me through a peaceful forest."</div>
        </div>
      </div>
    </div>
  );
};

export default WelcomeScreen;