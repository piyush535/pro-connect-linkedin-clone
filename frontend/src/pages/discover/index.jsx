import React, { useEffect, useMemo, useState } from "react";
import UserLayout from "@/layouts/UserLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllUsers,
  getAboutUser,
  getConnectionsRequest,
  getMyConnectionRequests,
  sendConnectionRequest,
} from "@/config/redux/action/authAction";
import Image from "next/image";
import styles from "./index.module.css";
import { useRouter } from "next/router";
import { BASE_URL } from "@/config";

// Array of tasteful LinkedIn-style cover gradients for the profile cards
const BANNER_GRADIENTS = [
  "linear-gradient(135deg, #0a66c2 0%, #004182 100%)",
  "linear-gradient(135deg, #0d9488 0%, #115e59 100%)",
  "linear-gradient(135deg, #6366f1 0%, #4338ca 100%)",
  "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
  "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
  "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)",
];

export default function DiscoverPage() {
  const authState = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // 'grid' (cards in rows) or 'list' (single-line rows)
  const [connectingMap, setConnectingMap] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      if (!authState.user) {
        dispatch(getAboutUser({ token }));
      }
      dispatch(getConnectionsRequest({ token }));
      dispatch(getMyConnectionRequests({ token }));
    }

    if (!authState.all_profiles_fetched) {
      dispatch(getAllUsers());
    }
  }, [dispatch, authState.all_profiles_fetched, authState.user]);

  const currentUserId = authState.user?.userId?._id || authState.user?._id;

  // Determine connection status for a target user ID
  const getConnectionStatus = (targetUserId) => {
    if (!targetUserId || !currentUserId) return "none";
    if (String(targetUserId) === String(currentUserId)) return "self";

    const allConns = [
      ...(Array.isArray(authState.connections) ? authState.connections : []),
      ...(Array.isArray(authState.connectionRequest)
        ? authState.connectionRequest
        : Array.isArray(authState.connectionRequest?.connections)
        ? authState.connectionRequest.connections
        : []),
    ];

    const match = allConns.find((item) => {
      const uId = item.userId?._id || item.userId;
      const cId = item.connectionId?._id || item.connectionId;
      return (
        (String(uId) === String(targetUserId) || String(cId) === String(targetUserId)) &&
        (String(uId) === String(currentUserId) || String(cId) === String(currentUserId))
      );
    });

    if (!match) return "none";
    if (match.status_accepted === true) return "connected";
    if (match.status_accepted === null) return "pending";
    return "none";
  };

  const handleConnect = async (e, targetUserId) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token || !targetUserId || connectingMap[targetUserId]) return;

    setConnectingMap((prev) => ({ ...prev, [targetUserId]: true }));
    try {
      await dispatch(sendConnectionRequest({ token, user_id: targetUserId })).unwrap();
    } catch (err) {
      console.error("Failed to send connection request:", err);
    } finally {
      setConnectingMap((prev) => ({ ...prev, [targetUserId]: false }));
    }
  };

  // Filter valid profiles and apply search query
  const filteredUsers = useMemo(() => {
    const list = (authState.all_users || []).filter((user) => user && user.userId);

    if (!searchQuery.trim()) return list;

    const query = searchQuery.toLowerCase().trim();
    return list.filter((user) => {
      const name = user.userId?.name?.toLowerCase() || "";
      const username = user.userId?.username?.toLowerCase() || "";
      const currentPost = user.currentPost?.toLowerCase() || "";
      const bio = user.bio?.toLowerCase() || "";
      const pastCompany = user.pastWork?.[0]?.company?.toLowerCase() || "";
      const pastPos = user.pastWork?.[0]?.position?.toLowerCase() || "";
      const school = user.education?.[0]?.school?.toLowerCase() || "";

      return (
        name.includes(query) ||
        username.includes(query) ||
        currentPost.includes(query) ||
        bio.includes(query) ||
        pastCompany.includes(query) ||
        pastPos.includes(query) ||
        school.includes(query)
      );
    });
  }, [authState.all_users, searchQuery]);

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.discoverPage}>
          {/* Header Card */}
          <div className={styles.headerContainer}>
            <div className={styles.headerTop}>
              <div className={styles.titleGroup}>
                <h1 className={styles.title}>Discover Professionals</h1>
                {authState.all_profiles_fetched && (
                  <span className={styles.countBadge}>
                    {filteredUsers.length} {filteredUsers.length === 1 ? "profile" : "profiles"}
                  </span>
                )}
              </div>
            </div>

            <p className={styles.subtitle}>
              Expand your network, discover industry leaders, and build valuable professional connections.
            </p>

            {/* Controls Bar: Search + View Switcher */}
            <div className={styles.controlsBar}>
              <div className={styles.searchBox}>
                <svg
                  className={styles.searchIcon}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, role, company or skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.searchInput}
                />
                {searchQuery && (
                  <button
                    className={styles.clearSearchBtn}
                    onClick={() => setSearchQuery("")}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* View mode toggle (Grid in rows vs Single-Line Row list) */}
              <div className={styles.viewToggleGroup}>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "grid" ? styles.viewToggleBtnActive : ""
                  }`}
                  title="Card Grid View (Profiles in a row)"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                    <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                    <rect x="14" y="14" width="7" height="7" rx="1"></rect>
                    <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                  </svg>
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "list" ? styles.viewToggleBtnActive : ""
                  }`}
                  title="Single-line list view"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <line x1="8" y1="6" x2="21" y2="6"></line>
                    <line x1="8" y1="12" x2="21" y2="12"></line>
                    <line x1="8" y1="18" x2="21" y2="18"></line>
                    <line x1="3" y1="6" x2="3.01" y2="6"></line>
                    <line x1="3" y1="12" x2="3.01" y2="12"></line>
                    <line x1="3" y1="18" x2="3.01" y2="18"></line>
                  </svg>
                  <span>Rows</span>
                </button>
              </div>
            </div>
          </div>

          {/* Loading Skeleton State */}
          {!authState.all_profiles_fetched && (
            <div className={styles.gridContainer}>
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div key={idx} className={styles.skeletonCard}>
                  <div className={styles.skeletonBanner}></div>
                  <div className={styles.skeletonAvatar}></div>
                  <div className={styles.skeletonLine}></div>
                  <div className={styles.skeletonLineShort}></div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {authState.all_profiles_fetched && filteredUsers.length === 0 && (
            <div className={styles.emptyState}>
              <svg
                className={styles.emptyStateIcon}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
                />
              </svg>
              <h3 className={styles.emptyStateTitle}>No professionals found</h3>
              <p className={styles.emptyStateText}>
                {searchQuery
                  ? `No profiles matching "${searchQuery}". Try a different keyword.`
                  : "No profiles are available at this moment."}
              </p>
              {searchQuery && (
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={() => setSearchQuery("")}
                >
                  Clear Search
                </button>
              )}
            </div>
          )}

          {/* GRID VIEW: Responsive Cards in Rows */}
          {authState.all_profiles_fetched &&
            filteredUsers.length > 0 &&
            viewMode === "grid" && (
              <div className={styles.gridContainer}>
                {filteredUsers.map((user, index) => {
                  const targetUserId = user.userId?._id;
                  const username = user.userId?.username || "user";
                  const name = user.userId?.name || "Professional";
                  const status = getConnectionStatus(targetUserId);
                  const isConnecting = connectingMap[targetUserId];
                  const bannerBg = BANNER_GRADIENTS[index % BANNER_GRADIENTS.length];

                  const headline =
                    user.currentPost ||
                    user.bio ||
                    (user.pastWork?.[0]
                      ? `${user.pastWork[0].position || "Role"} at ${
                          user.pastWork[0].company || "Company"
                        }`
                      : "Member of Pro Connect Network");

                  const experienceSnippet =
                    user.pastWork?.[0]?.company || user.education?.[0]?.school || null;

                  return (
                    <div
                      key={user._id || targetUserId || index}
                      className={styles.gridCard}
                      onClick={() => {
                        if (username) router.push(`/view_profile/${username}`);
                      }}
                    >
                      {/* Top Banner Gradient */}
                      <div
                        className={styles.cardBanner}
                        style={{ background: bannerBg }}
                      ></div>

                      {/* Overlapping Avatar */}
                      <div className={styles.avatarWrapper}>
                        <Image
                          className={styles.gridAvatar}
                          src={
                            user.userId?.profilePicture
                              ? `${BASE_URL}/${user.userId.profilePicture}`
                              : `${BASE_URL}/default.jpg`
                          }
                          alt={`${name}'s photo`}
                          width={68}
                          height={68}
                          unoptimized
                        />
                      </div>

                      {/* Card Body */}
                      <div className={styles.gridCardBody}>
                        <h2 className={styles.userName} title={name}>
                          {name}
                        </h2>
                        <p className={styles.userHandle}>@{username}</p>

                        <p className={styles.userHeadline} title={headline}>
                          {headline}
                        </p>

                        {experienceSnippet && (
                          <div className={styles.experienceTag} title={experienceSnippet}>
                            <svg
                              width="12"
                              height="12"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                              />
                            </svg>
                            <span>{experienceSnippet}</span>
                          </div>
                        )}

                        {/* Action Buttons Footer */}
                        <div className={styles.gridCardFooter}>
                          {status === "self" ? (
                            <button
                              type="button"
                              className={`${styles.connectBtn} ${styles.connectBtnSelf}`}
                              disabled
                              onClick={(e) => e.stopPropagation()}
                            >
                              You
                            </button>
                          ) : status === "connected" ? (
                            <button
                              type="button"
                              className={`${styles.connectBtn} ${styles.connectBtnConnected}`}
                              disabled
                              onClick={(e) => e.stopPropagation()}
                            >
                              <svg
                                width="14"
                                height="14"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2.5"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                              Connected
                            </button>
                          ) : status === "pending" ? (
                            <button
                              type="button"
                              className={`${styles.connectBtn} ${styles.connectBtnPending}`}
                              disabled
                              onClick={(e) => e.stopPropagation()}
                            >
                              <svg
                                width="14"
                                height="14"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <circle cx="12" cy="12" r="9"></circle>
                                <polyline points="12 7 12 12 15 15"></polyline>
                              </svg>
                              Pending
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={styles.connectBtn}
                              disabled={isConnecting}
                              onClick={(e) => handleConnect(e, targetUserId)}
                            >
                              <svg
                                width="14"
                                height="14"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                                />
                              </svg>
                              {isConnecting ? "Sending..." : "Connect"}
                            </button>
                          )}

                          <button
                            type="button"
                            className={styles.viewProfileBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (username) router.push(`/view_profile/${username}`);
                            }}
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          {/* LIST VIEW: All profiles in a single horizontal row */}
          {authState.all_profiles_fetched &&
            filteredUsers.length > 0 &&
            viewMode === "list" && (
              <div className={styles.listContainer}>
                {filteredUsers.map((user, index) => {
                  const targetUserId = user.userId?._id;
                  const username = user.userId?.username || "user";
                  const name = user.userId?.name || "Professional";
                  const status = getConnectionStatus(targetUserId);
                  const isConnecting = connectingMap[targetUserId];

                  const headline =
                    user.currentPost ||
                    user.bio ||
                    (user.pastWork?.[0]
                      ? `${user.pastWork[0].position || "Role"} at ${
                          user.pastWork[0].company || "Company"
                        }`
                      : "Member of LinkedIn Network");

                  return (
                    <div
                      key={user._id || targetUserId || index}
                      className={styles.listRowCard}
                      onClick={() => {
                        if (username) router.push(`/view_profile/${username}`);
                      }}
                    >
                      {/* Left: Avatar + Info in one line */}
                      <div className={styles.listLeftSection}>
                        <Image
                          className={styles.listAvatar}
                          src={
                            user.userId?.profilePicture
                              ? `${BASE_URL}/${user.userId.profilePicture}`
                              : `${BASE_URL}/default.jpg`
                          }
                          alt={`${name}'s photo`}
                          width={52}
                          height={52}
                          unoptimized
                        />
                        <div className={styles.listUserInfo}>
                          <div className={styles.listNameRow}>
                            <h3 className={styles.listUserName}>{name}</h3>
                            <span className={styles.listUserHandle}>@{username}</span>
                          </div>
                          <p className={styles.listHeadline}>{headline}</p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className={styles.listRightSection}>
                        {status === "self" ? (
                          <button
                            type="button"
                            className={`${styles.listConnectBtn} ${styles.connectBtnSelf}`}
                            disabled
                            onClick={(e) => e.stopPropagation()}
                          >
                            You
                          </button>
                        ) : status === "connected" ? (
                          <button
                            type="button"
                            className={`${styles.listConnectBtn} ${styles.connectBtnConnected}`}
                            disabled
                            onClick={(e) => e.stopPropagation()}
                          >
                            ✓ Connected
                          </button>
                        ) : status === "pending" ? (
                          <button
                            type="button"
                            className={`${styles.listConnectBtn} ${styles.connectBtnPending}`}
                            disabled
                            onClick={(e) => e.stopPropagation()}
                          >
                            ⏳ Pending
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.listConnectBtn}
                            disabled={isConnecting}
                            onClick={(e) => handleConnect(e, targetUserId)}
                          >
                            {isConnecting ? "Sending..." : "+ Connect"}
                          </button>
                        )}

                        <button
                          type="button"
                          className={styles.viewProfileBtn}
                          style={{ width: "auto", padding: "0.42rem 0.85rem" }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (username) router.push(`/view_profile/${username}`);
                          }}
                        >
                          Profile
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}
