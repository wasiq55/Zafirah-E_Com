import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard";
import { fetchAllProducts } from "../api/ProductApi";

const sliderData = [
  {
    id: 1,
    title: "Upgrade Your Everyday",
    subtitle: "Discover products made for your lifestyle",
    button: "Shop Now",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=85",
  },
  {
    id: 2,
    title: "Fresh Styles. Better Choices.",
    subtitle: "Explore our latest collection",
    button: "Explore Collection",
    image:
      "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1600&q=85",
  },
  {
    id: 3,
    title: "Smart Shopping Starts Here",
    subtitle: "Find your next favorite product",
    button: "Discover More",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1600&q=85",
  },
];

const categories = [
  {
    name: "Fashion",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Electronics",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Accessories",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Lifestyle",
    image:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Beauty",
    image:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Home",
    image:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=400&q=80",
  },
];

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pagination, setPagination] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSlide, setActiveSlide] = useState(0);

  const fetchProducts = async (search = "", page = 1) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetchAllProducts(search, page);

      setProducts(response?.products || []);
      setPagination(response?.pagination || {});
      setCurrentPage(page);
    } catch (error) {
      console.error("Products fetch error:", error);
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    fetchProducts(searchQuery.trim(), 1);
  };

  const handlePageChange = (page) => {
    fetchProducts(searchQuery, page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((previous) => (previous + 1) % sliderData.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const totalPages =
    pagination?.totalPages ||
    Math.ceil(
      (pagination?.totalProducts || 0) / (pagination?.limit || 10)
    );

  const visibleProducts = products.slice(0, 4);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 px-4 py-8">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-300"></div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-xl bg-white"
              ></div>
            ))}
          </div>

          <div className="h-10 w-64 animate-pulse rounded bg-slate-300"></div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-xl bg-white"
              ></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="rounded-2xl bg-white p-8 text-center shadow-md">
          <h2 className="text-xl font-bold text-slate-900">
            Something went wrong
          </h2>

          <p className="mt-2 text-slate-500">{error}</p>

          <button
            onClick={() => fetchProducts(searchQuery, currentPage)}
            className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="bg-slate-900 px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
        Free shipping on selected orders | Secure and easy payments
      </div>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          <button className="whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            All Categories
          </button>

          {categories.map((category) => (
            <button
              key={category.name}
              className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
            >
              {category.name}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-0 sm:px-6 lg:px-8 lg:pt-6">
        <div className="relative h-80 overflow-hidden bg-slate-900 sm:h-96 sm:rounded-2xl lg:h-[440px]">
          {sliderData.map((slide, index) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ${
                activeSlide === index
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="h-full w-full object-cover"
              />

              <div className="absolute inset-0 bg-black/50"></div>

              <div className="absolute inset-0 flex items-center px-6 sm:px-12 lg:px-16">
                <div className="max-w-xl text-white">
                  <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-300">
                    Zafirah Exclusive
                  </p>

                  <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
                    {slide.title}
                  </h1>

                  <p className="mt-4 text-sm text-slate-200 sm:text-lg">
                    {slide.subtitle}
                  </p>

                  <a
                    href="#products"
                    className="mt-6 inline-block rounded-lg bg-white px-6 py-3 text-sm font-bold text-slate-900 transition hover:bg-blue-100"
                  >
                    {slide.button}
                  </a>
                </div>
              </div>
            </div>
          ))}

          <button
            onClick={() =>
              setActiveSlide(
                (activeSlide - 1 + sliderData.length) % sliderData.length
              )
            }
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-900 shadow-md hover:bg-white"
          >
            ‹
          </button>

          <button
            onClick={() =>
              setActiveSlide((activeSlide + 1) % sliderData.length)
            }
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-900 shadow-md hover:bg-white"
          >
            ›
          </button>

          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
            {sliderData.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => setActiveSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  activeSlide === index
                    ? "w-8 bg-white"
                    : "w-2 bg-white/50"
                }`}
              ></button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((category) => (
            <button
              key={category.name}
              className="group overflow-hidden rounded-xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="h-28 overflow-hidden sm:h-36">
                <img
                  src={category.image}
                  alt={category.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              </div>

              <div className="px-2 py-3 text-center">
                <p className="text-sm font-bold text-slate-800">
                  {category.name}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="relative min-h-48 overflow-hidden rounded-2xl bg-blue-700 p-6 text-white">
            <div className="relative z-10 max-w-xs">
              <p className="text-sm font-semibold uppercase text-blue-200">
                Special Offer
              </p>

              <h2 className="mt-2 text-2xl font-extrabold">
                Discover Something New
              </h2>

              <p className="mt-2 text-sm text-blue-100">
                Explore products selected for your lifestyle.
              </p>

              <a
                href="#products"
                className="mt-5 inline-block rounded-lg bg-white px-4 py-2 text-sm font-bold text-blue-700"
              >
                Shop Now
              </a>
            </div>

            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500"></div>
            <div className="absolute -bottom-24 right-16 h-48 w-48 rounded-full bg-blue-800"></div>
          </div>

          <div className="relative min-h-48 overflow-hidden rounded-2xl bg-amber-500 p-6 text-white">
            <div className="relative z-10 max-w-xs">
              <p className="text-sm font-semibold uppercase text-amber-100">
                New Collection
              </p>

              <h2 className="mt-2 text-2xl font-extrabold">
                Find Your Everyday Essentials
              </h2>

              <p className="mt-2 text-sm text-amber-50">
                Browse our collection and find your next favorite item.
              </p>

              <a
                href="#products"
                className="mt-5 inline-block rounded-lg bg-white px-4 py-2 text-sm font-bold text-amber-700"
              >
                Explore Now
              </a>
            </div>

            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400"></div>
            <div className="absolute -bottom-24 right-10 h-48 w-48 rounded-full bg-amber-600"></div>
          </div>
        </div>
      </section>

      {visibleProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Customer Favorites
              </p>

              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Trending Products
              </h2>
            </div>

            <a
              href="#products"
              className="whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              View All
            </a>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product._id}
                id={product._id}
                title={product.title}
                images={product.images?.[0]}
                description={product.description}
                price={product.price}
                stock={product.stock}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-slate-900 px-6 py-10 text-center text-white sm:px-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">
            Shop with confidence
          </p>

          <h2 className="mt-3 text-2xl font-extrabold sm:text-4xl">
            Everything You Need, In One Place
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
            Discover products, manage your cart, and track your orders through
            one simple shopping platform.
          </p>

          <a
            href="#products"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-500"
          >
            Start Shopping
          </a>
        </div>
      </section>

      <section
        id="products"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Shop Collection
            </p>

            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              All Products
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Browse our complete product collection.
            </p>
          </div>

          <p className="text-sm text-slate-500">
            {pagination?.totalProducts || products.length} products available
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mb-8 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search products..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-7 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Search
          </button>

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                fetchProducts("", 1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </form>

        {products.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center">
            <div className="text-5xl">📦</div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              No products found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try another search or check back later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                id={product._id}
                title={product.title}
                images={product.images?.[0]}
                description={product.description}
                price={product.price}
                stock={product.stock}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex flex-wrap justify-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Previous
            </button>

            {[...Array(totalPages)].map((_, index) => {
              const page = index + 1;

              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`h-10 w-10 rounded-lg text-sm font-semibold ${
                    currentPage === page
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"
                  }`}
                >
                  {page}
                </button>
              );
            })}

            <button
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
};

export default HomePage;