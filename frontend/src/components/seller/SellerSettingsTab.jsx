import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { setUser } from "../../store/features/authSlice";
import { updateSellerProfile } from "../../api/SellerApis";
import { toast } from "react-toastify";
import { Save } from "lucide-react";

const SellerSettingsTab = ({ seller }) => {
  const dispatch = useDispatch();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: "",
    firstName: "",
    lastName: "",
    storeName: "",
    tagline: "",
    bio: "",
    supportEmail: "",
    supportPhone: "",
    city: "",
    state: "",
  });

  useEffect(() => {
    if (!seller) return;
    setForm({
      username: seller.username || "",
      firstName: seller.fullname?.firstName || "",
      lastName: seller.fullname?.lastName || "",
      storeName: seller.sellerProfile?.storeName || "",
      tagline: seller.sellerProfile?.tagline || "",
      bio: seller.sellerProfile?.bio || "",
      supportEmail: seller.sellerProfile?.supportEmail || seller.email || "",
      supportPhone: seller.sellerProfile?.supportPhone || "",
      city: seller.sellerProfile?.city || "",
      state: seller.sellerProfile?.state || "",
    });
  }, [seller]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateSellerProfile({
        username: form.username,
        fullname: {
          firstName: form.firstName,
          lastName: form.lastName,
        },
        sellerProfile: {
          storeName: form.storeName,
          tagline: form.tagline,
          bio: form.bio,
          supportEmail: form.supportEmail,
          supportPhone: form.supportPhone,
          city: form.city,
          state: form.state,
        },
      });
      if (res?.seller) {
        dispatch(setUser(res.seller));
      }
      toast.success(res?.message || "Studio settings saved!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-6"
    >
      <div>
        <h2 className="text-base font-bold text-stone-900">
          Storefront & Studio Identity
        </h2>
        <p className="text-xs text-stone-500">
          Configure your seller studio name, support contact details, and dispatch location.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Studio / Store Name
          </label>
          <input
            type="text"
            name="storeName"
            value={form.storeName}
            onChange={handleChange}
            placeholder="e.g. Zafirah Craft Studio"
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Store Tagline
          </label>
          <input
            type="text"
            name="tagline"
            value={form.tagline}
            onChange={handleChange}
            placeholder="e.g. Small-batch home & apparel"
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          About Your Studio
        </label>
        <textarea
          name="bio"
          rows={3}
          value={form.bio}
          onChange={handleChange}
          placeholder="Tell shoppers what makes your studio unique..."
          className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
        />
      </div>

      <div className="border-t border-stone-100 pt-5">
        <h3 className="text-sm font-bold text-stone-900 mb-4">
          Owner & Support Details
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Username
            </label>
            <input
              type="text"
              name="username"
              required
              value={form.username}
              onChange={handleChange}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              First Name
            </label>
            <input
              type="text"
              name="firstName"
              required
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Last Name
            </label>
            <input
              type="text"
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Support Email
            </label>
            <input
              type="email"
              name="supportEmail"
              value={form.supportEmail}
              onChange={handleChange}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              name="supportPhone"
              value={form.supportPhone}
              onChange={handleChange}
              placeholder="+91 98XXXXXXXX"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Dispatch City
            </label>
            <input
              type="text"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="e.g. Mumbai"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              State
            </label>
            <input
              type="text"
              name="state"
              value={form.state}
              onChange={handleChange}
              placeholder="e.g. Maharashtra"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3B1D0E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Studio Settings"}
        </button>
      </div>
    </form>
  );
};

export default SellerSettingsTab;
