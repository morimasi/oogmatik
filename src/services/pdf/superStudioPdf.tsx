import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 11,
    lineHeight: 1.5,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  header: {
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 9,
    color: '#64748B',
    marginTop: 2,
  },
  body: {
    marginTop: 8,
    marginBottom: 16,
  },
  pedagogicalBox: {
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 3,
    borderLeftColor: '#4F46E5',
    marginTop: 12,
  },
  pedagogicalTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#4F46E5',
    marginBottom: 3,
  },
  pedagogicalText: {
    fontSize: 9,
    color: '#334155',
  },
});

export interface SuperStudioPdfProps {
  title: string;
  grade: string;
  content: string;
  pedagogicalNote?: string;
}

/**
 * @react-pdf/renderer tabanlı A4 vektörel PDF şablonu.
 */
export const SuperStudioPdfDocument: React.FC<SuperStudioPdfProps> = ({
  title,
  grade,
  content,
  pedagogicalNote,
}) => (
  <Document title={title}>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>Super Türkçe Stüdyosu · {grade}. Sınıf</Text>
      </View>

      <View style={styles.body}>
        <Text>{content}</Text>
      </View>

      {pedagogicalNote && (
        <View style={styles.pedagogicalBox}>
          <Text style={styles.pedagogicalTitle}>Öğretmen Notu (Pedagojik Gerekçe)</Text>
          <Text style={styles.pedagogicalText}>{pedagogicalNote}</Text>
        </View>
      )}
    </Page>
  </Document>
);
