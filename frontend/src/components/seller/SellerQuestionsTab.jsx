import React, { useState } from "react";
import { HelpCircle, Send, CheckCircle2 } from "lucide-react";

const SellerQuestionsTab = ({ questions, loading, onAnswerQuestion }) => {
  const [drafts, setDrafts] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const handleSubmit = async (e, item) => {
    e.preventDefault();
    const answer = (drafts[item._id] || "").trim();
    if (!answer) return;
    try {
      setSubmittingId(item._id);
      await onAnswerQuestion(item.productId, item._id, answer);
      setDrafts((prev) => ({ ...prev, [item._id]: "" }));
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl bg-[#FAF9F7] p-10 text-center">
        <HelpCircle className="mx-auto h-10 w-10 text-stone-300 mb-3" />
        <h3 className="text-sm font-bold text-stone-900">
          No customer questions yet
        </h3>
        <p className="mt-1 text-xs text-stone-500">
          When shoppers ask questions on your product pages, they will appear here for you to answer.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((item) => (
        <div
          key={item._id}
          className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {item.productImage && (
                <img
                  src={item.productImage}
                  alt={item.productTitle}
                  className="h-10 w-10 rounded-lg object-cover bg-[#F3F2F0] shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-stone-900 truncate">
                  {item.productTitle}
                </p>
                <p className="text-[11px] text-stone-500">
                  Asked by {item.author || "Shopper"}
                  {item.createdAt
                    ? ` • ${new Date(item.createdAt).toLocaleDateString("en-IN")}`
                    : ""}
                </p>
              </div>
            </div>

            {item.answer ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                <CheckCircle2 className="h-3 w-3" />
                Answered
              </span>
            ) : (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 shrink-0">
                Awaiting Reply
              </span>
            )}
          </div>

          <p className="rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs font-semibold text-stone-900">
            Q: {item.question}
          </p>

          {item.answer && (
            <p className="text-xs text-stone-600 pl-1">
              <strong className="text-[#3B1D0E]">Your reply:</strong> {item.answer}
            </p>
          )}

          <form onSubmit={(e) => handleSubmit(e, item)} className="flex gap-2">
            <input
              type="text"
              value={drafts[item._id] ?? ""}
              onChange={(e) =>
                setDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))
              }
              placeholder={
                item.answer ? "Update your answer..." : "Write a helpful reply..."
              }
              className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
            <button
              type="submit"
              disabled={submittingId === item._id}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1D0E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {item.answer ? "Update" : "Reply"}
            </button>
          </form>
        </div>
      ))}
    </div>
  );
};

export default SellerQuestionsTab;
