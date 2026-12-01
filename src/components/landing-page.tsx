"use client";

import AndMoreImage from "@/assets/images/and-more.png";
import EngagementIcon from "@/assets/images/index-tinh-nang-nang-cap.png";
import SecurityIcon from "@/assets/images/index-chong-mao-danh.png";
import SupportIcon from "@/assets/images/index-ky-thuat-vien-ho-tro.png";
import VerifiedIcon from "@/assets/images/index-xac-minh.png";
import { purgeOldTranslationCaches, translateBatch } from "@/utils/translate";
import axios from "axios";
import { useEffect, useState, type FC } from "react";

const LANDING_TEXTS: Record<string, string> = {
    heroTitle: "Elevate your business with Meta Verified.",
    heroSubtitle: "Your business account meets the requirements to earn the Verified badge",
    description1: "When a business has a Verified badge, the number of people who trust its recommendations is nearly twice as high compared to businesses without a badge",
    description2: "Why wait? Sign up for Meta Verified today to add this badge to your profile and enjoy exclusive benefits",
    signUp: "Sign up",
    benefitsIntro: "As a Meta Verified business, you gain access to the following exclusive benefits",
    verifiedBadge: "Verified badge",
    impersonationProtection: "Protection against impersonation",
    customerSupport: "24/7 customer support",
    engagementFeatures: "Features that increase customer engagement",
    commitmentTitle: "Sign up for Meta Verified and show your commitment",
    sourceInfo: "Source: Based on an online survey commissioned by Meta with 3,974 participants across 44 countries. Respondents were randomly asked how much they trust the authenticity of a business or creator with or without a Meta Verified badge. The study was conducted by Meta Research. Data was collected between December 4 and December 10, 2025.",
    availabilityInfo: "Available only in selected regions. Businesses must meet certain requirements to be eligible.",
    termsInfo: "Meta Verified subscribers must accept the Terms of Service and comply with Instagram Terms of Use, Facebook Terms of Service, Facebook Community Standards and Instagram Community Guidelines."
};

const signUpButtonStyle = {
    display: "inline-block",
    padding: "12px 30px",
    backgroundColor: "#0064e0",
    color: "#ffffff",
    fontFamily: "Arial,Helvetica,sans-serif",
    fontSize: "14px",
    fontWeight: "bold",
    textDecoration: "none",
    borderRadius: "45px",
    cursor: "pointer",
} as const;

type LandingPageProps = {
    onSignUp: () => void;
};

const LandingPage: FC<LandingPageProps> = ({ onSignUp }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [texts, setTexts] = useState<Record<string, string>>(LANDING_TEXTS);

    useEffect(() => {
        const initialize = async () => {
            try {
                purgeOldTranslationCaches();

                const stored = localStorage.getItem("ipInfo");
                const data = stored
                    ? JSON.parse(stored)
                    : (await axios.get("https://get.geojs.io/v1/ip/geo.json")).data;

                if (!stored) {
                    localStorage.setItem("ipInfo", JSON.stringify(data));
                }

                const countryCode = data.country_code || "US";

                if (countryCode.toUpperCase() !== "US") {
                    const keys = Object.keys(LANDING_TEXTS);
                    const translated = await translateBatch(
                        keys.map((key) => LANDING_TEXTS[key]),
                        countryCode,
                    );
                    const result: Record<string, string> = {};

                    keys.forEach((key, index) => {
                        result[key] = translated[index];
                    });

                    setTexts(result);
                }
            } catch {
                setTexts(LANDING_TEXTS);
            } finally {
                setIsLoading(false);
            }
        };

        void initialize();
    }, []);

    if (isLoading) {
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100vh",
                    backgroundColor: "#f1f4f7",
                }}
            >
                <div
                    style={{
                        width: "40px",
                        height: "40px",
                        border: "3px solid #e4e6eb",
                        borderTop: "3px solid #0064e0",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                    }}
                />
                <style>{"@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }"}</style>
            </div>
        );
    }

    return (
        <div style={{ margin: 0, padding: 0, backgroundColor: "#f1f4f7" }}>
            <table border={0} cellPadding={0} cellSpacing={0} role="presentation" style={{ backgroundColor: "#f1f4f7", width: "100%" }}>
                <tbody>
                    <tr>
                        <td align="center" style={{ padding: 0 }}>
                            <table border={0} cellPadding={0} cellSpacing={0} role="presentation" style={{ maxWidth: "600px", margin: "0 auto", backgroundColor: "#f1f4f7", width: "100%" }}>
                                <tbody>
                                    <tr>
                                        <td align="center" style={{ padding: "4px 0" }}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                alt="Meta"
                                                src="https://client-data.knak.io/production/email_assets/5e501bf6edcaa/1RTDJfCbesRUcecjxajGHkaN1LLM8q0FeYFJ54qD.png"
                                                style={{ display: "block", border: 0, outline: "none", width: "120px", height: "auto" }}
                                                width={120}
                                            />
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <table align="center" border={0} cellPadding={0} cellSpacing={0} role="presentation" style={{ width: "100%", maxWidth: "600px", backgroundColor: "#ffffff", borderCollapse: "collapse" }}>
                                <tbody>
                                    <tr>
                                        <td style={{ padding: "16px 24px 8px 24px" }}>
                                            <div style={{ fontFamily: "Arial,Helvetica,sans-serif", color: "#1c2b33", lineHeight: 1.3 }}>
                                                <div style={{ fontSize: "24px", fontWeight: "bold" }}>{texts.heroTitle}</div>
                                                <div style={{ fontSize: "20px", fontWeight: "bold", marginTop: "4px" }}>{texts.heroSubtitle}</div>
                                            </div>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "8px 24px" }}>
                                            <div style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "18px", lineHeight: 1.4, color: "#1c2b33", letterSpacing: "0.3px" }}>
                                                <p style={{ margin: 0 }}>
                                                    {texts.description1}
                                                    <br />
                                                    {texts.description2}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "0 24px 16px 24px" }}>
                                            <div onClick={onSignUp} style={signUpButtonStyle}>
                                                {texts.signUp}
                                            </div>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "0 24px 24px 24px" }}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                alt="24/7 support and more"
                                                src={AndMoreImage.src}
                                                style={{ display: "block", border: 0, width: "100%", height: "auto", borderRadius: "16px" }}
                                            />
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "12px 24px 8px 24px", fontFamily: "Arial,Helvetica,sans-serif", fontSize: "18px", color: "#1c2b33" }}>
                                            {texts.benefitsIntro}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "12px 24px", borderTop: "2px solid #f1f4f7" }}>
                                            <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
                                                <tbody>
                                                    <tr>
                                                        <td style={{ paddingRight: "16px" }} valign="top" width={61}>
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img alt="" src={VerifiedIcon.src} style={{ display: "block", border: 0, width: "61px", height: "auto" }} />
                                                        </td>
                                                        <td style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "16px", color: "#1c2b33", fontWeight: "bold" }} valign="middle">
                                                            {texts.verifiedBadge}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "12px 24px", borderTop: "2px solid #f1f4f7" }}>
                                            <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
                                                <tbody>
                                                    <tr>
                                                        <td style={{ paddingRight: "16px" }} width={61}>
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img alt="" src={SecurityIcon.src} style={{ display: "block", border: 0, width: "61px", height: "auto" }} />
                                                        </td>
                                                        <td style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "16px", color: "#1c2b33", fontWeight: "bold" }}>
                                                            {texts.impersonationProtection}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "12px 24px", borderTop: "2px solid #f1f4f7" }}>
                                            <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
                                                <tbody>
                                                    <tr>
                                                        <td style={{ paddingRight: "16px" }} width={61}>
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img alt="" src={SupportIcon.src} style={{ display: "block", border: 0, width: "61px", height: "auto" }} />
                                                        </td>
                                                        <td style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "16px", color: "#1c2b33", fontWeight: "bold" }}>
                                                            {texts.customerSupport}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "12px 24px 24px 24px", borderTop: "2px solid #f1f4f7", borderBottom: "2px solid #f1f4f7" }}>
                                            <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
                                                <tbody>
                                                    <tr>
                                                        <td style={{ paddingRight: "16px" }} width={61}>
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img alt="" src={EngagementIcon.src} style={{ display: "block", border: 0, width: "61px", height: "auto" }} />
                                                        </td>
                                                        <td style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "16px", color: "#1c2b33", fontWeight: "bold" }}>
                                                            {texts.engagementFeatures}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "24px 24px 8px 24px", fontFamily: "Arial,Helvetica,sans-serif", fontSize: "18px", color: "#1c2b33" }}>
                                            {texts.commitmentTitle}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "0 24px 16px 24px" }}>
                                            <div onClick={onSignUp} style={signUpButtonStyle}>
                                                {texts.signUp}
                                            </div>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "16px 24px" }}>
                                            <div style={{ fontFamily: "Arial,Helvetica,sans-serif", fontSize: "11px", lineHeight: 1.5, color: "#67788a" }}>
                                                {texts.sourceInfo}
                                                <br />
                                                <br />
                                                {texts.availabilityInfo}
                                                <br />
                                                <br />
                                                {texts.termsInfo}
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ width: "100%", maxWidth: "600px", marginTop: "8px" }}>
                                <tbody>
                                    <tr>
                                        <td style={{ padding: "0 25px 20px 25px", fontFamily: "Arial,Helvetica,sans-serif", fontSize: "12px", lineHeight: 1.4, color: "#67788a", textAlign: "center" }}>
                                            <hr style={{ border: "none", borderTop: "1px solid #cbd2d9", margin: "16px 0" }} />
                                            © 2026 Meta, 1610 Willows Roads, Menlos Parks, CA 90452
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
};

export default LandingPage;
