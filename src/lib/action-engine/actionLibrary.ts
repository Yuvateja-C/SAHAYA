import { ActionTemplate } from './types';

/**
 * ============================================================================
 * SAHAYA - Controlled Action Library
 * ============================================================================
 * Controlled, safe, practical next steps designed for older adults.
 * Strictly non-clinical, non-diagnostic. Contains ZERO medications, dosages,
 * or treatment prescriptions.
 */

export const ACTION_LIBRARY: ActionTemplate[] = [
  // 1. ACCESSIBILITY
  {
    actionKey: 'acc-explore-routes',
    category: 'ACCESSIBILITY',
    title: 'Explore easier entrances or routes',
    defaultSteps: [
      'Check whether the destination has step-free entrances, ramps, or automated doors.',
      'Explore whether parking or dropping off closer to an accessible entrance reduces walking.',
      'Plan your arrival at a quieter hour to make moving around less crowded.',
    ],
    applicableBarriers: ['mobility', 'environmental_accessibility', 'vision'],
    applicableImpacts: ['independence', 'daily_routine', 'community_participation'],
  },
  {
    actionKey: 'acc-ask-destination',
    category: 'ACCESSIBILITY',
    title: 'Ask the destination about accessibility options',
    defaultSteps: [
      'Call or ask staff in advance whether seating or escort assistance is available.',
      'Find out if elevators or ground-floor accommodations exist for your activity.',
      'Ask if accessible restrooms and resting benches are situated along your route.',
    ],
    applicableBarriers: ['environmental_accessibility', 'mobility', 'information_access'],
    applicableImpacts: ['community_participation', 'social_participation', 'safety'],
  },
  {
    actionKey: 'acc-transport-options',
    category: 'ACCESSIBILITY',
    title: 'Consider alternative transport or direct drop-offs',
    defaultSteps: [
      'Look into local senior ride services, dial-a-ride, or community shuttles.',
      'Coordinate with a trusted family member or neighbor for door-to-door transit.',
      'Allow extra time before and after trips so you never feel hurried.',
    ],
    applicableBarriers: ['mobility', 'vision', 'environmental_accessibility'],
    applicableImpacts: ['independence', 'community_participation'],
  },

  // 2. ENVIRONMENT
  {
    actionKey: 'env-adjust-setup',
    category: 'ENVIRONMENT',
    title: 'Explore adjusting your immediate surroundings',
    defaultSteps: [
      'Identify specific physical factors creating difficulty (e.g. poor lighting, high steps, clutter).',
      'Improve task lighting with brighter, non-glare lamps in areas where you do this activity.',
      'Ensure pathways are clear of trip hazards and supportive handholds are accessible.',
    ],
    applicableBarriers: ['environmental_accessibility', 'vision', 'mobility'],
    applicableImpacts: ['safety', 'daily_routine', 'independence'],
  },
  {
    actionKey: 'env-timing-route',
    category: 'ENVIRONMENT',
    title: 'Adjust timing or path to avoid environmental obstacles',
    defaultSteps: [
      'Choose times of day when natural lighting is best or weather conditions are mildest.',
      'Pick paved, level routes with handrails or resting spots rather than uneven terrain.',
      'Take planned pauses at halfway points to keep your energy steady.',
    ],
    applicableBarriers: ['environmental_accessibility', 'mobility'],
    applicableImpacts: ['safety', 'community_participation', 'daily_routine'],
  },

  // 3. SOCIAL SUPPORT
  {
    actionKey: 'soc-trusted-support',
    category: 'SOCIAL_SUPPORT',
    title: 'Ask someone you trust to join or support the activity',
    defaultSteps: [
      'Share with a close friend or family member what parts of this routine have felt harder.',
      'Invite them to accompany you for shared outings or check-ins.',
      'Agree on specific, comfortable ways they can assist without taking over.',
    ],
    applicableBarriers: ['mobility', 'communication', 'vision', 'memory_or_routine'],
    applicableImpacts: ['social_participation', 'community_participation', 'independence', 'safety'],
  },
  {
    actionKey: 'soc-community-groups',
    category: 'SOCIAL_SUPPORT',
    title: 'Explore community groups or shared companion programs',
    defaultSteps: [
      'Explore local community center, faith organization, or senior group offerings.',
      'Check if volunteer companion or walking buddy programs are available in your area.',
      'Connect with peers who share your interests and routine preferences.',
    ],
    applicableBarriers: ['communication', 'mobility', 'information_access'],
    applicableImpacts: ['social_participation', 'community_participation'],
  },

  // 4. ROUTINE
  {
    actionKey: 'rou-time-pacing',
    category: 'ROUTINE',
    title: 'Try a different time or pacing for this activity',
    defaultSteps: [
      'Schedule this activity during the time of day when your energy and comfort are highest.',
      'Build in relaxed buffer time before and after so you do not feel rushed.',
      'Try doing shorter, more frequent sessions rather than one extended session.',
    ],
    applicableBarriers: ['mobility', 'memory_or_routine', 'other'],
    applicableImpacts: ['daily_routine', 'independence'],
  },
  {
    actionKey: 'rou-manageable-steps',
    category: 'ROUTINE',
    title: 'Break the activity into smaller manageable steps',
    defaultSteps: [
      'Divide the routine into 2 or 3 distinct stages with rest breaks in between.',
      'Focus on completing the stages that bring you the most joy or satisfaction.',
      'Prepare items or materials ahead of time to reduce standing or physical effort.',
    ],
    applicableBarriers: ['memory_or_routine', 'mobility', 'other'],
    applicableImpacts: ['daily_routine', 'independence'],
  },

  // 5. COMMUNICATION
  {
    actionKey: 'com-easier-format',
    category: 'COMMUNICATION',
    title: 'Request information in a format that is easier to use',
    defaultSteps: [
      'Ask for written summaries, large-print documents, or digital text you can zoom into.',
      'Request conversations take place in quiet, well-lit spaces with low background noise.',
      'Ask speakers to speak at a steady pace and confirm key details together.',
    ],
    applicableBarriers: ['communication', 'hearing', 'vision', 'information_access'],
    applicableImpacts: ['social_participation', 'community_participation', 'independence'],
  },
  {
    actionKey: 'com-trusted-partner',
    category: 'COMMUNICATION',
    title: 'Involve a trusted partner when communicating or navigating',
    defaultSteps: [
      'Invite a trusted friend or family member to join important conversations.',
      'Prepare a short checklist of questions together before appointments or visits.',
      'Have your companion take notes so you can review key details calmly later.',
    ],
    applicableBarriers: ['communication', 'hearing', 'memory_or_routine'],
    applicableImpacts: ['independence', 'social_participation', 'safety'],
  },

  // 6. INFORMATION ACCESS
  {
    actionKey: 'inf-simpler-info',
    category: 'INFORMATION_ACCESS',
    title: 'Ask for simpler or official accessibility guidance',
    defaultSteps: [
      'Request printed step-by-step guides, maps, or schedule brochures.',
      'Reach out to local community information desks or navigators for guidance.',
      'Confirm opening times, quiet hours, and facility accessibility ahead of leaving home.',
    ],
    applicableBarriers: ['information_access', 'memory_or_routine', 'vision'],
    applicableImpacts: ['community_participation', 'daily_routine', 'independence'],
  },

  // 7. SELF ADVOCACY
  {
    actionKey: 'adv-prepare-explanation',
    category: 'SELF_ADVOCACY',
    title: 'Prepare a simple way to express what support you need',
    defaultSteps: [
      'Formulate a clear 1-sentence statement describing what makes this activity difficult.',
      'Politely let organizers, hosts, or staff know what practical adjustment would help.',
      'Keep a small card or contact number with your preferences and trusted contacts.',
    ],
    applicableBarriers: ['communication', 'hearing', 'mobility', 'environmental_accessibility'],
    applicableImpacts: ['independence', 'social_participation', 'safety'],
  },

  // 8. ACTIVITY ADAPTATION
  {
    actionKey: 'adp-adaptive-tools',
    category: 'ACTIVITY_ADAPTATION',
    title: 'Explore adaptive tools or supportive aids',
    defaultSteps: [
      'Look into practical aids that reduce bending, reaching, or heavy lifting strain.',
      'Consider supportive ergonomic items (e.g. walking stick, jar opener, grab rails, seating).',
      'Try doing portions of the routine seated rather than standing for long periods.',
    ],
    applicableBarriers: ['mobility', 'vision', 'environmental_accessibility', 'other'],
    applicableImpacts: ['independence', 'daily_routine', 'safety'],
  },

  // 9. PROFESSIONAL DISCUSSION (Safe suggestion, non-diagnostic)
  {
    actionKey: 'pro-discuss-changes',
    category: 'PROFESSIONAL_DISCUSSION',
    title: 'Discuss continuing changes with an appropriate qualified professional',
    defaultSteps: [
      'Note when you first observed this change and how it has affected your daily routine.',
      'Share your concrete observations (such as specific stairs or walking distances) at your next visit.',
      'Ask your doctor, physical therapist, or occupational specialist about practical strategies.',
    ],
    applicableBarriers: ['mobility', 'vision', 'hearing', 'communication', 'memory_or_routine', 'other'],
    applicableImpacts: ['safety', 'independence', 'daily_routine', 'social_participation'],
    requiresContinuingPattern: false,
  },
];
