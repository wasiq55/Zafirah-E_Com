import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { axiosInstance } from "../config/axiosInstance";
import { updateProduct } from "../api/ProductApi";
import { toast } from "react-toastify";

const CATEGORY_OPTIONS = [
  "Fashion",
  "Electronics",
  "Accessories",
  "Lifestyle",
  "Beauty",
  "Home",
];

const CreateProduct = ({
  initialProduct = null,
  onProductCreated,
  onProductUpdated,
  onCancel,
}) => {
  const isEditMode = Boolean(initialProduct?._id);
  const [orderedImages, setOrderedImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: initialProduct?.title || "",
      description: initialProduct?.description || "",
      price: initialProduct?.price?.amount || "",
      stock: initialProduct?.stock ?? "",
      category: initialProduct?.category || "Lifestyle",
      badge: initialProduct?.badge || "New Arrival",
    },
  });

  useEffect(() => {
    reset({
      title: initialProduct?.title || "",
      description: initialProduct?.description || "",
      price: initialProduct?.price?.amount || "",
      stock: initialProduct?.stock ?? "",
      category: initialProduct?.category || "Lifestyle",
      badge: initialProduct?.badge || "New Arrival",
    });

    if (initialProduct?._id && Array.isArray(initialProduct.images)) {
      setOrderedImages(
        initialProduct.images.map((url, idx) => ({
          id: `existing-${idx}-${url}`,
          preview: url,
          url,
          isExisting: true,
        }))
      );
    } else {
      setOrderedImages([]);
    }
  }, [initialProduct, reset]);

  const handleImageUpload = (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;

    if (picked.length + orderedImages.length > 5) {
      toast.info("Maximum 5 images allowed");
      e.target.value = "";
      return;
    }

    // Sort multi-selected files naturally by name (1, 2, 3...) without async FileReader race
    const sortedPicked =
      picked.length > 1
        ? [...picked].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, {
              numeric: true,
              sensitivity: "base",
            })
          )
        : picked;

    const addedEntries = sortedPicked.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      preview: URL.createObjectURL(file),
      isExisting: false,
    }));

    setOrderedImages((prev) => [...prev, ...addedEntries]);
    e.target.value = "";
  };

  const removeImage = (indexToRemove) => {
    setOrderedImages((prev) => {
      const target = prev[indexToRemove];
      if (target && !target.isExisting && target.preview) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((_, index) => index !== indexToRemove);
    });
  };

  const moveImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedImages.length) return;
    setOrderedImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const onSubmit = async (data) => {
    if (!isEditMode && orderedImages.length === 0) {
      toast.error("Please select at least one image");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode) {
        const res = await updateProduct(initialProduct._id, {
          title: data.title,
          description: data.description,
          stock: parseInt(data.stock, 10) || 0,
          category: data.category,
          badge: data.badge,
          images: orderedImages.map((item) => item.url).filter(Boolean),
          price: {
            amount: parseFloat(data.price),
            currency: initialProduct?.price?.currency || "INR",
          },
        });
        toast.success("Product updated successfully!");
        onProductUpdated && onProductUpdated(res.product);
        return;
      }

      const formData = new FormData();
      orderedImages.forEach((item) => {
        if (item.file) {
          formData.append("images", item.file);
        }
      });
      formData.append("title", data.title);
      formData.append("description", data.description);
      formData.append("stock", data.stock);
      formData.append("category", data.category);
      formData.append("badge", data.badge);
      formData.append(
        "price",
        JSON.stringify({
          amount: parseFloat(data.price),
          currency: "INR",
        })
      );

      const response = await axiosInstance.post(
        "/products/create-product",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.data) {
        toast.success("Product created successfully!");
        orderedImages.forEach((item) => {
          if (!item.isExisting && item.preview) {
            URL.revokeObjectURL(item.preview);
          }
        });
        reset();
        setOrderedImages([]);
        onProductCreated && onProductCreated(response.data.product);
      }
    } catch (error) {
      console.error("Error saving product:", error);
      toast.error(
        error.response?.data?.message ||
          "Failed to save product. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      encType="multipart/form-data"
      className="mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-6 space-y-5"
    >
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
          Product Title
        </label>
        <input
          type="text"
          {...register("title", { required: "Title is required" })}
          className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
          placeholder="Enter product name"
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
          Description
        </label>
        <textarea
          {...register("description", { required: "Description is required" })}
          className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
          rows="4"
          placeholder="Enter product description"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Category
          </label>
          <select
            {...register("category")}
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Badge Label
          </label>
          <select
            {...register("badge")}
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
          >
            <option value="New Arrival">New Arrival</option>
            <option value="Bestseller">Bestseller</option>
            <option value="Featured">Featured</option>
            <option value="Limited">Limited</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Price (₹)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("price", {
              required: "Price is required",
              min: { value: 0.01, message: "Price must be greater than 0" },
            })}
            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
            placeholder="Enter price"
          />
          {errors.price && (
            <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Stock
          </label>
          <input
            type="number"
            {...register("stock", {
              required: "Stock is required",
              min: { value: 0, message: "Stock cannot be negative" },
            })}
            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
            placeholder="Enter stock quantity"
          />
          {errors.stock && (
            <p className="mt-1 text-xs text-red-600">{errors.stock.message}</p>
          )}
        </div>
      </div>

      {/* Ordered Images Section (1, 2, 3, 4, 5) */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Product Images Order (1 = Main Cover, up to 5)
          </label>
          {orderedImages.length > 0 && (
            <span className="text-[11px] text-stone-500">
              Use &larr; / &rarr; to reorder
            </span>
          )}
        </div>

        {!isEditMode && (
          <>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="image-upload"
              disabled={orderedImages.length >= 5}
            />
            <label
              htmlFor="image-upload"
              className={`inline-block rounded-xl border border-stone-300 bg-[#F7F6F4] px-4 py-2 text-xs font-semibold text-stone-800 transition ${
                orderedImages.length >= 5
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer hover:border-stone-900"
              }`}
            >
              Choose Images ({orderedImages.length}/5)
            </label>
          </>
        )}

        {orderedImages.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {orderedImages.map((item, index) => (
              <div
                key={item.id}
                className="relative overflow-hidden rounded-xl border border-stone-200 bg-[#F7F6F4] p-1.5"
              >
                <div className="relative">
                  <img
                    src={item.preview}
                    alt={`Product image ${index + 1}`}
                    className="h-28 w-full rounded-lg object-cover"
                  />
                  <span
                    className={`absolute left-1.5 top-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      index === 0
                        ? "bg-[#3B1D0E] text-white"
                        : "bg-white/95 text-stone-900"
                    }`}
                  >
                    #{index + 1} {index === 0 ? "Cover" : ""}
                  </span>
                  {(!isEditMode || orderedImages.length > 1) && (
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-stone-900/90 text-xs text-white hover:bg-red-600 cursor-pointer"
                    >
                      &times;
                    </button>
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveImage(index, -1)}
                    className="flex-1 rounded-md border border-stone-200 bg-white py-1 text-[11px] font-semibold text-stone-700 hover:border-stone-900 disabled:opacity-35 cursor-pointer"
                  >
                    &larr; Move
                  </button>
                  <button
                    type="button"
                    disabled={index === orderedImages.length - 1}
                    onClick={() => moveImage(index, 1)}
                    className="flex-1 rounded-md border border-stone-200 bg-white py-1 text-[11px] font-semibold text-stone-700 hover:border-stone-900 disabled:opacity-35 cursor-pointer"
                  >
                    Move &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-stone-300 px-5 py-2.5 text-xs font-semibold text-stone-700 hover:border-stone-900 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-[#3B1D0E] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting
            ? "Saving..."
            : isEditMode
            ? "Update Product"
            : "Save Product"}
        </button>
      </div>
    </form>
  );
};

export default CreateProduct;
