export type QuestionType = 'scale' | 'boolean' | 'text';

export interface FeedbackQuestion {
  key: string;
  label: string;
  type: QuestionType;
  required: boolean;
  lowLabel?: string;
  highLabel?: string;
  isNPS?: boolean;
}

export const FEEDBACK_QUESTIONS: Record<string, FeedbackQuestion[]> = {
  qsr: [
    { key: 'overall_satisfaction', label: 'How would you rate your overall satisfaction with your dining experience today?',   type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'value_for_money',      label: 'Did you feel that you received value for money based on your dining experience?',   type: 'boolean', required: true  },
    { key: 'staff_friendliness',   label: 'How would you rate the friendliness and helpfulness of our staff?',                 type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'speed_of_service',     label: 'How satisfied are you with the speed of service at our restaurant?',                type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'likelihood_to_return', label: 'How likely are you to dine at our restaurant again in the future?',                 type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'additional_comments',  label: 'Please share any additional comments or feedback about your experience today.',     type: 'text',    required: false },
    { key: 'nps',                  label: 'How likely are you to recommend us to a friend or colleague?',                      type: 'scale',   required: true,  lowLabel: 'Not likely', highLabel: 'Very likely', isNPS: true },
  ],

  cinema: [
    { key: 'overall_satisfaction',     label: 'How would you rate your overall satisfaction with your movie-going experience?',            type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'movie_selection',          label: 'How satisfied were you with the selection of movies available?',                            type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'screen_audio_quality',     label: 'How satisfied were you with the quality of the screen and audio during the screening?',     type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'cleanliness',              label: 'How clean and well-maintained was the cinema auditorium?',                                  type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'food_beverage',            label: 'How satisfied were you with the variety and quality of food and beverage options?',         type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'ticketing_experience',     label: 'How easy and convenient was the ticket purchase process?',                                  type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'crowd_seating_management', label: 'How well-managed were the crowd and seating arrangements during the screening?',           type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'staff_friendliness',       label: 'How friendly and helpful were the staff members?',                                         type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'value_for_money',          label: 'Did you feel that you received value for money during your visit?',                        type: 'boolean', required: true  },
    { key: 'likelihood_to_return',     label: 'How likely are you to visit our cinema again in the future?',                              type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'likelihood_to_recommend',  label: 'How likely are you to recommend our cinema to a friend or colleague?',                     type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'improvement_suggestion',   label: 'Is there anything specific we could do to enhance your future visits?',                    type: 'text',    required: false },
    { key: 'additional_comments',      label: 'Please share any additional comments or feedback about your experience.',                  type: 'text',    required: false },
    { key: 'nps',                      label: 'How likely are you to recommend us to a friend or colleague?',                             type: 'scale',   required: true,  lowLabel: 'Not likely', highLabel: 'Very likely', isNPS: true },
  ],

  hotel: [
    { key: 'overall_experience',        label: 'How would you rate your overall experience at our hotel?',                                type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'room_cleanliness_comfort',  label: 'How satisfied were you with the cleanliness and comfort of your room?',                   type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'staff_friendliness',        label: 'How would you rate the friendliness and professionalism of our staff?',                   type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'restaurant_bar_experience', label: 'How was your experience with our restaurant and bar?',                                    type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'facilities_satisfaction',   label: 'How satisfied were you with our hotel facilities (Wi-Fi, pool, spa, gym)?',               type: 'scale',   required: true,  lowLabel: 'Low', highLabel: 'High' },
    { key: 'value_for_money',           label: 'Do you feel the price of your stay matched the value of the experience?',                type: 'boolean', required: true  },
    { key: 'would_recommend',           label: 'Would you recommend our hotel to others?',                                                type: 'boolean', required: true  },
    { key: 'additional_comments',       label: 'What is one thing we could do to improve, or do you have any additional comments?',      type: 'text',    required: false },
    { key: 'nps',                       label: 'How likely are you to recommend us to a friend or colleague?',                            type: 'scale',   required: true,  lowLabel: 'Not likely', highLabel: 'Very likely', isNPS: true },
  ],
};

export const FEEDBACK_BUSINESSES = ['qsr', 'cinema', 'hotel'];

export function hasFeedback(business: string): boolean {
  return FEEDBACK_BUSINESSES.includes(business);
}

// NPS calculation
export function calculateNPS(scores: number[]): {
  promoters: number; passives: number; detractors: number;
  promoterPct: number; passivePct: number; detractorPct: number;
  npsScore: number; total: number;
} {
  const total      = scores.length;
  if (total === 0) return { promoters: 0, passives: 0, detractors: 0, promoterPct: 0, passivePct: 0, detractorPct: 0, npsScore: 0, total: 0 };

  const promoters  = scores.filter((s) => s >= 9).length;
  const passives   = scores.filter((s) => s >= 7 && s <= 8).length;
  const detractors = scores.filter((s) => s <= 6).length;

  const promoterPct  = Math.round((promoters  / total) * 100);
  const passivePct   = Math.round((passives   / total) * 100);
  const detractorPct = Math.round((detractors / total) * 100);
  const npsScore     = promoterPct - detractorPct;

  return { promoters, passives, detractors, promoterPct, passivePct, detractorPct, npsScore, total };
}
