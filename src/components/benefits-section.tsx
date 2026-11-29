"use client";

import Benefit1 from "@/assets/images/1.webp";
import Benefit2 from "@/assets/images/2.webp";
import Benefit3 from "@/assets/images/3.webp";
import Benefit4 from "@/assets/images/4.webp";
import Image from 'next/image';
import { useEffect, useState, type FC } from "react";

interface BenefitsSectionProps {
  texts: Record<string, string>;
}

const BenefitsSection: FC<BenefitsSectionProps> = ({ texts }) => {
  const [activeBenefit, setActiveBenefit] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);

  const benefits = [
    {
      id: "verified-badge",
      title: texts.verifiedBadge || "Verified badge",
      description:
        texts.verifiedBadgeDesc ||
        "The badge means that your profile was verified by Meta based on your activity across Meta technologies, or information or documents that you provided.",
      image: Benefit1,
    },
    {
      id: "impersonation-protection",
      title: texts.impersonationProtection || "Impersonation protection",
      description:
        texts.impersonationProtectionDesc ||
        "Protect your brand with proactive impersonation monitoring. Meta will remove accounts that we determine are pretending to be you.",
      image: Benefit2,
    },
    {
      id: "enhanced-support",
      title: texts.enhancedSupport || "Enhanced support",
      description:
        texts.enhancedSupportDesc ||
        "Get 24/7 access to email or chat agent support.",
      image: Benefit3,
    },
    {
      id: "upgraded-profile",
      title: texts.upgradedProfile || "Upgraded profile features",
      description:
        texts.upgradedProfileDesc ||
        "Enrich your profile by adding images to your links to help boost engagement.",
      image: Benefit4,
    },
  ];

  useEffect(() => {
    const track = document.getElementById("benefitsTrack");
    if (!track) return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const cards = track.querySelectorAll(".benefit-card");
          let index = 0;
          let min = Infinity;

          cards.forEach((card, i) => {
            const dist = Math.abs(
              card.getBoundingClientRect().left -
                track.getBoundingClientRect().left,
            );
            if (dist < min) {
              min = dist;
              index = i;
            }
          });

          setCurrentSlide(index);
          ticking = false;
        });
        ticking = true;
      }
    };

    track.addEventListener("scroll", handleScroll);
    return () => track.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="benefits-wrap">
      <div className="benefits-head">
        <h2>
          {texts.creatorToolkit ||
            "A creator toolkit to take your brand further"}
        </h2>
        <p>
          {texts.creatorToolkitDesc ||
            "Explore key Meta Verified benefits available for Facebook and Instagram. See creator plans and pricing for additional benefits."}
        </p>
      </div>

      <div className="benefits-subtitle">
        {texts.metaVerifiedBenefits || "Meta Verified benefits"}
      </div>

      <div className="benefits-desktop">
        <div className="benefits-list" id="benefitsList">
          {benefits.map((benefit, index) => (
            <div
              key={benefit.id}
              className={`benefit-link ${activeBenefit === index ? "active" : ""}`}
              onClick={() => setActiveBenefit(index)}
            >
              <h4>{benefit.title}</h4>
              <p>{benefit.description}</p>
            </div>
          ))}
        </div>

        <div className="benefits-preview">
          <Image
            id="benefitsPreview"
            src={benefits[activeBenefit].image}
            alt="preview"
            width={benefits[activeBenefit].image.width}
            height={benefits[activeBenefit].image.height}
          />
        </div>
      </div>

      <div className="benefits-mobile">
        <div className="slider-track" id="benefitsTrack">
          {benefits.map((benefit) => (
            <div key={benefit.id} className="benefit-card">
              <div className="card-img">
                <Image
                  src={benefit.image}
                  alt={benefit.title}
                  width={benefit.image.width}
                  height={benefit.image.height}
                  sizes="(max-width: 768px) 90vw, 100vw"
                />
              </div>
              <div className="card-title">{benefit.title}</div>
              <div className="card-text">{benefit.description}</div>
            </div>
          ))}
        </div>

        <div className="slider-dots" id="benefitsDots">
          {benefits.map((benefit, index) => (
            <span
              key={benefit.id}
              className={`s-dot ${currentSlide === index ? "active" : ""}`}
            />
          ))}
        </div>
      </div>

      <div className="benefits-line" />
    </div>
  );
};

export default BenefitsSection;
