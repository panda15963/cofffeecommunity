import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { User } from "@supabase/supabase-js";
import { isMobileSupabaseConfigured, supabase } from "@/lib/supabase";
import { COLORS } from "@/lib/theme";

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) setModalVisible(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSendMagicLink() {
    if (!supabase || !email.trim()) return;
    setLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: "brewatlas://auth/callback" },
    });
    setLoading(false);
    setMessage(
      error
        ? error.message
        : "입력하신 이메일로 로그인 링크를 보냈습니다. 메일함을 확인해 주세요."
    );
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {user ? user.email?.split("@")[0] : "BrewAtlas 브루어"}
        </Text>
        <Text style={styles.sub}>
          {user
            ? `로그인됨 · ${user.email}`
            : "로그인하면 웹과 앱의 원두 도감·카페 리뷰·홈카페 레시피가 동기화됩니다."}
        </Text>

        {user ? (
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleSignOut}>
            <Text style={styles.secondaryBtnText}>로그아웃</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.primaryBtnText}>로그인 팝업 열기</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Native Popup Login Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>BrewAtlas 로그인</Text>
            <Text style={styles.modalSub}>
              {isMobileSupabaseConfigured
                ? "이메일을 입력하면 매직 링크로 간편 로그인됩니다."
                : "mobile/.env 파일에 Supabase URL과 Anon Key를 먼저 설정해 주세요."}
            </Text>

            {isMobileSupabaseConfigured && (
              <>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="brewer@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.primaryBtn}
                  disabled={loading}
                  onPress={handleSendMagicLink}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading ? "전송 중..." : "이메일 로그인 링크 받기"}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {message ? <Text style={styles.notice}>{message}</Text> : null}

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeBtnText}>닫기</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.espresso },
  sub: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  primaryBtn: {
    backgroundColor: COLORS.espresso,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  primaryBtnText: { color: "#fffbeb", fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 6,
  },
  secondaryBtnText: { color: COLORS.espresso, fontSize: 14, fontWeight: "700" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: COLORS.espresso },
  modalSub: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  notice: { fontSize: 12, color: COLORS.origin, lineHeight: 18 },
  closeBtn: { alignItems: "center", paddingVertical: 6 },
  closeBtnText: { fontSize: 13, color: COLORS.muted, fontWeight: "600" },
});
