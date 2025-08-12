import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Loader2, X, CheckCircle, AlertTriangle } from 'lucide-react';

const SendOfferModal = ({ isOpen, onClose, candidate, jobTitle }) => {
  const [mailContent, setMailContent] = useState({ recipient: '', subject: '', body: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null); // 'success' or 'error'

  // Pre-populate email content when the modal opens or candidate changes
  useEffect(() => {
    if (isOpen && candidate) {
      setMailContent({
        recipient: candidate.email,
        subject: `Job Offer: ${jobTitle} at HireWise`,
        body: `Dear ${candidate.full_name},

Following our review process, we were incredibly impressed with your profile and are delighted to extend an offer of employment for the ${jobTitle} position.

Your skills and experience are an excellent match for our team. We believe you will be a great asset and are excited about the possibility of you joining us.

A detailed offer letter with compensation and benefits is attached for your review. Please let us know if you have any questions.

Best regards,
The HireWise Team
`,
      });
      setStatus(null); // Reset status on open
    }
  }, [isOpen, candidate, jobTitle]);

  const handleSendEmail = async () => {
    if (!mailContent.recipient || !mailContent.subject || !mailContent.body) {
      alert('Please fill out all email fields.');
      return;
    }

    setIsLoading(true);
    try {
      // Call the API route to send the email
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mailContent),
      });

      const result = await response.json();

      if (response.ok) {
        setStatus('success');
      } else {
        setStatus('error');
        console.error('Email send failed:', result.error);
      }
    } catch (error) {
      setStatus('error');
      console.error('An unexpected error occurred:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
      >
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="relative w-full max-w-2xl p-6 bg-white rounded-lg shadow-lg"
        >
          <button onClick={onClose} className="absolute text-gray-500 top-4 right-4 hover:text-gray-800">
            <X size={20} />
          </button>
          
          <h2 className="mb-4 text-2xl font-bold text-gray-800">
            Send Offer to {candidate?.full_name}
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Recipient</label>
              <input
                type="email"
                value={mailContent.recipient}
                onChange={(e) => setMailContent({ ...mailContent, recipient: e.target.value })}
                className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Subject</label>
              <input
                type="text"
                value={mailContent.subject}
                onChange={(e) => setMailContent({ ...mailContent, subject: e.target.value })}
                className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Body</label>
              <textarea
                rows="10"
                value={mailContent.body}
                onChange={(e) => setMailContent({ ...mailContent, body: e.target.value })}
                className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              onClick={handleSendEmail}
              disabled={isLoading}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white transition-colors bg-purple-600 border border-transparent rounded-md shadow-sm hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Mail className="w-4 h-4 mr-2" />
              )}
              {isLoading ? 'Sending...' : 'Send Offer'}
            </button>
          </div>

          <AnimatePresence>
            {status && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                className={`mt-4 p-3 rounded-md flex items-center ${
                  status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}
              >
                {status === 'success' ? (
                  <CheckCircle className="w-5 h-5 mr-2" />
                ) : (
                  <AlertTriangle className="w-5 h-5 mr-2" />
                )}
                {status === 'success' ? 'Email sent successfully!' : 'Failed to send email. Check console for details.'}
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SendOfferModal;
