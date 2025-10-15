/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { FunctionResponseScheduling } from '@google/genai';
import { FunctionCall } from '../state';

export const mentalCoachTools: FunctionCall[] = [
  {
    name: 'start_breathing_exercise',
    description:
      'Initiates a guided breathing exercise for the user to follow. Specify the duration in seconds.',
    parameters: {
      type: 'OBJECT',
      properties: {
        duration_seconds: {
          type: 'NUMBER',
          description:
            'The duration of the exercise in seconds. For example, 60.',
        },
      },
      required: ['duration_seconds'],
    },
    isEnabled: true,
    scheduling: FunctionResponseScheduling.INTERRUPT,
  },
  {
    name: 'guided_meditation',
    description: 'Starts a guided meditation session on a specific topic.',
    parameters: {
      type: 'OBJECT',
      properties: {
        topic: {
          type: 'STRING',
          description:
            'The topic for the meditation, such as `stress relief`, `focus`, or `gratitude`.',
        },
      },
      required: ['topic'],
    },
    isEnabled: true,
    scheduling: FunctionResponseScheduling.INTERRUPT,
  },
  {
    name: 'set_positive_affirmation',
    description: 'Helps the user set and repeat a positive affirmation.',
    parameters: {
      type: 'OBJECT',
      properties: {
        affirmation_text: {
          type: 'STRING',
          description:
            'The positive affirmation text the user wants to focus on.',
        },
      },
      required: ['affirmation_text'],
    },
    isEnabled: true,
    scheduling: FunctionResponseScheduling.INTERRUPT,
  },
  {
    name: 'guided_visualization',
    description:
      'Starts a guided visualization exercise for the user. Users can choose a theme for a more immersive experience.',
    parameters: {
      type: 'OBJECT',
      properties: {
        theme: {
          type: 'STRING',
          description:
            "The theme for the visualization, such as 'peaceful forest' or 'ocean waves'.",
        },
      },
      required: ['theme'],
    },
    isEnabled: true,
    scheduling: FunctionResponseScheduling.INTERRUPT,
  },
];