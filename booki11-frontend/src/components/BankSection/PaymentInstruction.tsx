"use client";
import { FC } from "react";
import { AlertCircle } from "lucide-react";

interface PaymentInstructionProps {
  className?: string;
}

const PaymentInstruction: FC<PaymentInstructionProps> = () => {
  return (
    <div className="border-t border-[#2c3e50] bg-yellow-900/10 p-3 sm:p-4 rounded-lg font-noto-bengali">
      <div className="grid grid-cols-[auto_1fr] gap-3">
        {/* Icon */}
        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />

        {/* Content */}
        <div className="space-y-2">
          <div className="text-yellow-600 font-semibold text-sm">
            📢 গুরুত্বপূর্ণ নির্দেশনা
          </div>

          <p className="text-yellow-200 text-xs sm:text-sm leading-relaxed">
            Booki11 সর্বদা ক্রেতা ও বিক্রেতার নিরাপদ লেনদেন নিশ্চিত করতে{" "}
            <span className="font-semibold">মধ্যস্থতাকারী</span> হিসেবে কাজ করে।
          </p>

          <div className="text-yellow-200 text-xs sm:text-sm leading-relaxed">
            <p className="font-semibold">🔒 লেনদেন প্রক্রিয়া:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>
                 ক্রেতার নিরাপত্তা নিশ্চিত করতে Booki11 বিক্রেতার <span className="font-semibold">Coin Lock</span> করে রাখে।
              </li>
              <li>
                ক্রেতা পেমেন্ট সম্পন্ন করার পর{" "}
                <span className="text-green-400">&quot;Fund Transfer Completed&quot;</span>{" "}
                ক্লিক করবেন।
              </li>
              <li>
                বিক্রেতা পেমেন্ট পাওয়ার পর{" "}
                <span className="text-green-400">&quot;Payment Received&quot;</span>{" "}
                ক্লিক করবেন।
              </li>
            </ul>
          </div>

          <p className="text-red-400 text-xs sm:text-sm leading-relaxed">
            ⚠️ পেমেন্ট পাওয়ার{" "}
            <span className="font-semibold">১০ থেকে ৩০ মিনিটের মধ্যে</span>{" "}
            &quot;Payment Received&quot; ক্লিক করুন।  
            নির্দেশনা লঙ্ঘন করলে আপনার{" "}
            <span className="font-semibold">অ্যাকাউন্ট স্থগিত</span> হতে পারে।
          </p>

          <p className="text-yellow-300 text-xs sm:text-sm leading-relaxed">
            👉 Booki11 ভেরিফিকেশন প্রক্রিয়ার মাধ্যমে প্রতিটি লেনদেনের নিরাপত্তা
            নিশ্চিত করে।  
            কোনো সমস্যা বা অভিযোগ প্রমাণিত হলে {" "}
            <span className="font-semibold">অ্যাকাউন্ট স্থগিত</span> করা হবে।
          </p>

          <p className="text-yellow-300 text-xs sm:text-sm">
            💬 সমস্যায় পড়লে Telegram এ যোগাযোগ করুন: 
            <a 
              href="https://t.me/booki11support" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 font-semibold ml-1 underline"
            >
              @booki11support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentInstruction;
