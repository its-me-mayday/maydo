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
        <View style={styles.header}>
          <Text style={styles.kicker}>Maydo</Text>
          <Text style={styles.title}>Todo</Text>
          <Text style={styles.subtitle}>
            {completedCount} completati su {todos.length}
          </Text>
        </View>

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={addTodo}
            placeholder="Nuovo todo"
            placeholderTextColor="#7d858c"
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
            <Text style={styles.addButtonText}>Add</Text>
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
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nessun todo</Text>
              <Text style={styles.emptyText}>Aggiungi il primo elemento.</Text>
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
    backgroundColor: '#f5f1e8',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  header: {
    marginBottom: 24,
  },
  kicker: {
    color: '#5f6b57',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#1d2528',
    fontSize: 44,
    fontWeight: '800',
    lineHeight: 50,
  },
  subtitle: {
    color: '#59656b',
    fontSize: 16,
    marginTop: 8,
  },
  composer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d7d0c3',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1d2528',
    flex: 1,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#2f5d50',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
  },
  addButtonPressed: {
    backgroundColor: '#24483e',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: 28,
  },
  todoRow: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#ded6c9',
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
    borderColor: '#8d9791',
    borderRadius: 8,
    borderWidth: 2,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  checkboxDone: {
    backgroundColor: '#2f5d50',
    borderColor: '#2f5d50',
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
    color: '#1d2528',
    fontSize: 16,
    fontWeight: '600',
  },
  todoDone: {
    color: '#7a8480',
    textDecorationLine: 'line-through',
  },
  deleteButton: {
    alignItems: 'center',
    borderColor: '#d9b4a8',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 10,
  },
  deleteButtonPressed: {
    backgroundColor: '#f5dfd8',
  },
  deleteButtonText: {
    color: '#8f3f2f',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    color: '#1d2528',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    color: '#59656b',
    fontSize: 15,
    marginTop: 6,
  },
});
