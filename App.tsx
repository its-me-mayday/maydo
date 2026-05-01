import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Todo = {
  id: string;
  title: string;
  done: boolean;
};

const initialTodos: Todo[] = [
  { id: '1', title: 'Definire la prima schermata', done: true },
  { id: '2', title: 'Aggiungere un nuovo todo', done: false },
  { id: '3', title: 'Provare l’app con Expo Go', done: false },
];

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [draft, setDraft] = useState('');

  const completedCount = useMemo(
    () => todos.filter((todo) => todo.done).length,
    [todos]
  );

  const addTodo = () => {
    const title = draft.trim();

    if (!title) {
      return;
    }

    setTodos((currentTodos) => [
      {
        id: String(Date.now()),
        title,
        done: false,
      },
      ...currentTodos,
    ]);
    setDraft('');
  };

  const toggleTodo = (id: string) => {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );
  };

  const removeTodo = (id: string) => {
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Text style={styles.kicker}>MAYDO</Text>
            <Text style={styles.statusPill}>LIVE</Text>
          </View>
          <Text style={styles.title}>Neon tasks</Text>
          <View style={styles.progressShell}>
            <View
              style={[
                styles.progressFill,
                { width: `${todos.length ? (completedCount / todos.length) * 100 : 0}%` },
              ]}
            />
          </View>
          <Text style={styles.subtitle}>
            {completedCount}/{todos.length} sync completati
          </Text>
        </View>

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={addTodo}
            placeholder="Inserisci task"
            placeholderTextColor="#7c7aa7"
            returnKeyType="done"
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            onPress={addTodo}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.addButtonPressed,
            ]}
          >
            <Text style={styles.addButtonText}>ADD</Text>
          </Pressable>
        </View>

        <FlatList
          data={todos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.todoRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.done }}
                onPress={() => toggleTodo(item.id)}
                style={[styles.checkbox, item.done && styles.checkboxDone]}
              >
                {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
              </Pressable>

              <Pressable
                onPress={() => toggleTodo(item.id)}
                style={styles.todoTextButton}
              >
                <Text style={[styles.todoText, item.done && styles.todoDone]}>
                  {item.title}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => removeTodo(item.id)}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.deleteButtonPressed,
                ]}
              >
                <Text style={styles.deleteButtonText}>DEL</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nessun task</Text>
              <Text style={styles.emptyText}>Aggiungi il primo segnale.</Text>
            </View>
          }
        />

        <StatusBar style="dark" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#080712',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  glowTop: {
    backgroundColor: '#00f5ff',
    borderRadius: 140,
    height: 190,
    opacity: 0.12,
    position: 'absolute',
    right: -92,
    top: -70,
    width: 190,
  },
  glowBottom: {
    backgroundColor: '#ff2bd6',
    borderRadius: 150,
    bottom: 44,
    height: 210,
    left: -118,
    opacity: 0.1,
    position: 'absolute',
    width: 210,
  },
  header: {
    borderBottomColor: '#262245',
    borderBottomWidth: 1,
    marginBottom: 22,
    paddingBottom: 22,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  kicker: {
    color: '#00f5ff',
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  statusPill: {
    backgroundColor: '#1d1436',
    borderColor: '#ff2bd6',
    borderRadius: 8,
    borderWidth: 1,
    color: '#ff79e6',
    fontSize: 12,
    fontWeight: '900',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  title: {
    color: '#f8f7ff',
    fontSize: 42,
    fontWeight: '900',
    lineHeight: 48,
    textTransform: 'uppercase',
  },
  progressShell: {
    backgroundColor: '#141226',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    height: 10,
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#00f5ff',
    height: '100%',
  },
  subtitle: {
    color: '#a8a3d3',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    textTransform: 'uppercase',
  },
  composer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  input: {
    backgroundColor: '#111022',
    borderColor: '#35305c',
    borderRadius: 8,
    borderWidth: 1,
    color: '#f8f7ff',
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#00f5ff',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
  },
  addButtonPressed: {
    backgroundColor: '#78fbff',
  },
  addButtonText: {
    color: '#080712',
    fontSize: 16,
    fontWeight: '900',
  },
  listContent: {
    paddingBottom: 28,
  },
  todoRow: {
    alignItems: 'center',
    backgroundColor: '#111022',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: '#080712',
    borderColor: '#00f5ff',
    borderRadius: 8,
    borderWidth: 2,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  checkboxDone: {
    backgroundColor: '#ff2bd6',
    borderColor: '#ff2bd6',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  todoTextButton: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
  },
  todoText: {
    color: '#f8f7ff',
    fontSize: 16,
    fontWeight: '800',
  },
  todoDone: {
    color: '#7c7aa7',
    textDecorationLine: 'line-through',
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#1a1025',
    borderColor: '#ff2bd6',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 10,
  },
  deleteButtonPressed: {
    backgroundColor: '#351438',
  },
  deleteButtonText: {
    color: '#ff79e6',
    fontSize: 13,
    fontWeight: '900',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    color: '#f8f7ff',
    fontSize: 18,
    fontWeight: '900',
  },
  emptyText: {
    color: '#a8a3d3',
    fontSize: 15,
    marginTop: 6,
  },
});
