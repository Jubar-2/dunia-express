"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EMPTY_SUPPORT_FORM, SUPPORT_SUBJECT_OPTIONS } from "../_data";
import type { SupportMessageFormValues } from "../_types";

export function SendMessageCard() {
  const [values, setValues] =
    useState<SupportMessageFormValues>(EMPTY_SUPPORT_FORM);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (patch: Partial<SupportMessageFormValues>) => {
    setSubmitted(false);
    setValues((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValues(EMPTY_SUPPORT_FORM);
    setSubmitted(true);
  };

  const labelClass =
    "block font-sans text-[13px] font-semibold leading-[1.3] text-[#111111]";
  const inputClass =
    "mt-[6px] h-[30px] w-full rounded-[5px] border border-[#E5E5E5] bg-white px-[10px] font-sans text-[11px] text-[#111111] placeholder:text-[#8E8E8E] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20";

  return (
    <section
      aria-labelledby="send-message-heading"
      className="rounded-[12px] border border-[#F2D5D5] bg-[#FCE0E0] px-[18px] pb-[18px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[12px]">
        <Image
          src="/figma/fa_paper-plane.svg"
          alt=""
          width={38}
          height={38}
          unoptimized
          aria-hidden="true"
          className="mt-[2px] h-[38px] w-[38px] shrink-0 object-contain"
        />
        <div>
          <h2
            id="send-message-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
          >
            Send Us a Message
          </h2>
          <p className="mt-[3px] font-sans text-[11.5px] leading-[1.35] text-[#666666]">
            Fill out the form and we&apos;ll get back to you soon.
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-[18px] flex flex-col gap-[12px]">
        {/* Name & Email Row */}
        <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
          <div>
            <label htmlFor="support-name" className={labelClass}>
              Your Name
              <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
                *
              </span>
            </label>
            <input
              id="support-name"
              name="name"
              type="text"
              required
              value={values.name}
              onChange={(e) => handleChange({ name: e.target.value })}
              placeholder="Enter your name"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="support-email" className={labelClass}>
              Your Email
              <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
                *
              </span>
            </label>
            <input
              id="support-email"
              name="email"
              type="email"
              required
              value={values.email}
              onChange={(e) => handleChange({ email: e.target.value })}
              placeholder="Enter your email"
              className={inputClass}
            />
          </div>
        </div>

        {/* Subject */}
        <div>
          <label htmlFor="support-subject" className={labelClass}>
            Subject
            <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
              *
            </span>
          </label>
          <div className="relative mt-[6px]">
            <select
              id="support-subject"
              name="subject"
              required
              value={values.subject}
              onChange={(e) => handleChange({ subject: e.target.value })}
              className={`h-[30px] w-full cursor-pointer appearance-none rounded-[5px] border border-[#E5E5E5] bg-white pl-[10px] pr-[28px] font-sans text-[11px] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20 ${
                values.subject ? "text-[#111111]" : "text-[#8E8E8E]"
              }`}
            >
              <option value="">Select your subject</option>
              {SUPPORT_SUBJECT_OPTIONS.map((subject) => (
                <option key={subject} value={subject} className="text-[#111111]">
                  {subject}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-[8px] top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-[#111111]"
              strokeWidth={2}
            />
          </div>
        </div>

        {/* Message */}
        <div>
          <label htmlFor="support-message" className={labelClass}>
            Your Message
            <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
              *
            </span>
          </label>
          <textarea
            id="support-message"
            name="message"
            required
            value={values.message}
            onChange={(e) => handleChange({ message: e.target.value })}
            placeholder="Write your message..."
            className="mt-[6px] h-[94px] w-full resize-none rounded-[6px] border border-[#E5E5E5] bg-white p-[10px] font-sans text-[11.5px] text-[#111111] placeholder:text-[#8E8E8E] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20"
          />
        </div>

        {submitted && (
          <p
            role="status"
            className="text-center font-sans text-[11.5px] font-medium text-[#15803D]"
          >
            Message sent! Our support team will get back to you soon.
          </p>
        )}

        {/* Submit Button */}
        <div className="mt-[6px] flex justify-center">
          <button
            type="submit"
            className="inline-flex h-[30px] w-full max-w-[230px] cursor-pointer items-center justify-center gap-[8px] rounded-[5px] bg-[#DB0102] px-5 font-sans text-[13px] font-bold text-white transition-colors hover:bg-[#B80102] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB0102]/40"
          >
            <Image
              src="/figma/fa_paper-plane (1).svg"
              alt=""
              width={15}
              height={15}
              unoptimized
              aria-hidden="true"
              className="h-[15px] w-[15px] shrink-0 object-contain"
            />
            <span>Send Message</span>
          </button>
        </div>
      </form>
    </section>
  );
}
