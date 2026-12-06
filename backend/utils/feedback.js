// Gentle, deterministic feedback (no AI needed, so it can never be distressing or wrong).
export const quizFeedback = (percentage, language = 'english') => {
  const hi = language === 'hindi';
  if (percentage >= 80) return hi ? 'बहुत बढ़िया! आपने बहुत अच्छा किया। 🌟' : 'Wonderful! You did really well. 🌟';
  if (percentage >= 50) return hi ? 'अच्छा प्रयास! आप बहुत अच्छा कर रहे हैं।' : 'Nice effort! You are doing well.';
  return hi ? 'कोई बात नहीं, कोशिश करना ही बड़ी बात है। हम फिर से खेल सकते हैं।' : "That's perfectly fine. Trying is what matters, and we can play again anytime.";
};
